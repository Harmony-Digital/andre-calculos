import "server-only";
import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { authorize, type Role } from "@/modules/auth/session";
import { createSystemClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { hostedValidationEnabled } from "@/modules/validation/environment";
import { localMode, localRequest, transaction } from "./local";
import { clock, settingsSchema } from "./planner";
import { ReviewError, check, people, seed, type Book } from "./workflow";

const bucket = "andre-validacao-dezembro";
const host = "project-rucji.vercel.app";
const accounts = {
  "6d07e560-0010-4000-8000-000000000001": {
    email: "advogada@validacao.invalid",
    person: people.lawyer,
  },
  "6d07e560-0010-4000-8000-000000000002": {
    email: "andre@validacao.invalid",
    person: people.calculator,
  },
  "6d07e560-0010-4000-8000-000000000003": {
    email: "outro-cliente@validacao.invalid",
    person: people.second,
  },
} as const;
export function reviewMode() {
  return localMode() || hostedValidationEnabled(process.env);
}
export async function reviewSession(roles: readonly Role[], write = false) {
  const local = localMode();
  if (local) {
    check(await localRequest(write), "Origem indisponível.");
  } else {
    const h = await headers();
    check(
      hostedValidationEnabled(process.env) &&
        h.get("host") === host &&
        (!h.has("x-forwarded-host") || h.get("x-forwarded-host") === host) &&
        (!h.has("x-forwarded-proto") ||
          h.get("x-forwarded-proto") === "https") &&
        (!write || h.get("origin") === "https://" + host),
      "Demonstração indisponível.",
    );
  }
  const { user, profile } = await authorize(roles);
  const reserved = accounts[user.id as keyof typeof accounts];
  const person = local
    ? Object.values(people).find((p) => p.id === user.id)
    : reserved && reserved.email === user.email
      ? reserved.person
      : null;
  check(
    person && person.role === profile.role && profile.id === user.id,
    "Acesso indisponível.",
  );
  return { person, id: user.id, local };
}
type Session = Awaited<ReturnType<typeof reviewSession>>;
type Client = ReturnType<typeof createSystemClient>;
type Event = "seed" | "batch" | "order" | "file" | "settings";
export type Attachment = { mime: string; bytes: Uint8Array };
type Store = (file: Attachment | "example") => string;
const unavailable = "Não foi possível acessar a demonstração. Tente novamente.";
const conflict =
  "A demonstração mudou em outra sessão. Recarregue a página antes de continuar.";

async function save(
  db: Client,
  actor: string,
  revision: number,
  book: Book,
  event: Event,
) {
  const result = await db.rpc("save_portal_review", {
    actor,
    expected_revision: revision,
    payload: book as unknown as Json,
    event_name: event,
  });
  check(
    !result.error && (result.data === 0 || result.data === revision + 1),
    unavailable,
  );
  return result.data !== 0;
}
async function load(db: Client, actor: string) {
  // Duas primeiras visitas simultâneas podem tentar preparar os mesmos exemplos.
  for (let i = 0; i < 2; i++) {
    const { data, error } = await db.rpc("read_portal_review", { actor });
    const snapshot = z
      .object({ revision: z.int().nonnegative(), content: z.unknown() })
      .safeParse(data);
    check(!error && snapshot.success, unavailable);
    const { revision, content } = snapshot.data;
    if (revision === 0 && content === null) {
      const book = seed(clock(), new Date().toISOString());
      if (await save(db, actor, 0, book, "seed")) return { book, revision: 1 };
      continue;
    }
    const book = content as Book;
    check(
      revision > 0 &&
        book &&
        Array.isArray(book.orders) &&
        Array.isArray(book.audit) &&
        book.clients?.marina &&
        book.clients?.sofia &&
        settingsSchema.safeParse(book.settings).success,
      unavailable,
    );
    return { book, revision };
  }
  throw new ReviewError(conflict);
}

// As projeções para componentes cliente são preparadas no servidor. Nunca
// enviar o livro inteiro, o identificador do Storage ou URLs de acesso ao cliente.
export async function readBook<T>(
  session: Session,
  project: (book: Book) => T,
) {
  if (session.local) return transaction(project);
  const { book } = await load(createSystemClient(), session.id);
  return project(book);
}
function path(id: string) {
  check(z.uuid().safeParse(id).success, unavailable);
  return "anexos/" + id;
}
export async function updateBook<T>(
  session: Session,
  event: Exclude<Event, "seed">,
  work: (book: Book, store: Store) => T,
) {
  if (session.local)
    return transaction((book, db) =>
      work(book, (file) => {
        if (file === "example") return file;
        const id = randomUUID();
        db.prepare("insert into attachments values(?,?,?)").run(
          id,
          file.mime,
          file.bytes,
        );
        return id;
      }),
    );
  const db = createSystemClient();
  const { book, revision } = await load(db, session.id);
  const pending = new Map<string, Attachment>();
  const result = work(book, (file) => {
    if (file === "example") return file;
    const id = randomUUID();
    pending.set(path(id), file);
    return id;
  });
  if (result === null) return result;
  const uploaded: string[] = [];
  const storage = db.storage.from(bucket);
  for (const [key, file] of pending) {
    const { error } = await storage.upload(key, file.bytes, {
      contentType: file.mime,
      upsert: false,
    });
    if (error) {
      if (uploaded.length) await storage.remove(uploaded);
      throw new ReviewError("Não foi possível guardar o anexo fictício.");
    }
    uploaded.push(key);
  }
  // Não apagar anexos se a confirmação do servidor se perder após a gravação.
  if (!(await save(db, session.id, revision, book, event))) {
    if (uploaded.length) await storage.remove(uploaded);
    throw new ReviewError(conflict);
  }
  return result;
}

export async function readAttachment(
  session: Session,
  id: string,
): Promise<Attachment> {
  const key = path(id);
  if (session.local) {
    const row = transaction((_, db) =>
      db.prepare("select mime,bytes from attachments where id=?").get(id),
    );
    check(row && row.bytes instanceof Uint8Array, unavailable);
    return { mime: String(row.mime), bytes: row.bytes };
  }
  const signed = await createSystemClient()
    .storage.from(bucket)
    .createSignedUrl(key, 45);
  check(!signed.error && signed.data, unavailable);
  const response = await fetch(signed.data.signedUrl, {
    cache: "no-store",
    redirect: "error",
  });
  const mime = response.headers.get("content-type")?.split(";")[0] ?? "";
  check(
    response.ok &&
      [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "application/octet-stream",
      ].includes(mime),
    unavailable,
  );
  const bytes = new Uint8Array(await response.arrayBuffer());
  check(bytes.length > 0 && bytes.length <= 3000000, unavailable);
  return { mime, bytes };
}
