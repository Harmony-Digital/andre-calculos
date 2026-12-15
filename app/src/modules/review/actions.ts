"use server";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { DatabaseSync } from "node:sqlite";
import { authorize } from "@/modules/auth/session";
import { localRequest, transaction } from "./local";
import {
  clock,
  requestSchema,
  settingsSchema,
  simulate,
  type Line,
  type RequestData,
} from "./planner";
import {
  actionNames,
  advance,
  belongs,
  check,
  existingLoad,
  makeEntry,
  origin,
  people,
  type Book,
  type Entry,
  type Person,
  type Kind,
} from "./workflow";
import { formatMoney } from "@/lib/utils";
export type Result = { message: string; ok?: boolean; href?: string };
async function viewer() {
  check(await localRequest(true), "Demonstração local indisponível.");
  const { user, profile } = await authorize(["calculator", "client"]);
  const person = Object.values(people).find(
    (p) => p.id === user.id && p.role === profile.role,
  );
  check(person, "Acesso indisponível.");
  return person;
}
function problem(e: unknown) {
  return {
    message:
      e instanceof Error &&
      !("code" in e) &&
      !(e instanceof z.ZodError) &&
      !(e instanceof SyntaxError) &&
      !(e instanceof TypeError)
        ? e.message
        : "Confira os dados e tente novamente.",
  };
}
function done(message: string, href?: string) {
  revalidatePath("/app", "layout");
  revalidatePath("/painel", "layout");
  return { ok: true, message, href };
}
type Attachment = { mime: string; bytes: Uint8Array } | "example";
async function upload(
  form: FormData,
  key: string,
  kind: Kind,
): Promise<Attachment> {
  const f = form.get(key);
  if (!(f instanceof File) || !f.size) {
    check(
      form.get(key + "-sample") === "on",
      "Anexe o arquivo ou escolha o exemplo fictício.",
    );
    return "example";
  }
  check(f.size <= 3000000, "Use um arquivo fictício de até 3 MB.");
  const bytes = new Uint8Array(await f.arrayBuffer());
  const start = Buffer.from(bytes.subarray(0, 8));
  const pdf =
    start.toString("ascii").startsWith("%PDF-") &&
    f.name.toLowerCase().endsWith(".pdf");
  if (kind === "pjc" && f.name.toLowerCase().endsWith(".pjc"))
    return { bytes, mime: "application/octet-stream" };
  if (kind === "receipt" && start.toString("hex") === "89504e470d0a1a0a")
    return { bytes, mime: "image/png" };
  if (kind === "receipt" && start.toString("hex").startsWith("ffd8ff"))
    return { bytes, mime: "image/jpeg" };
  check(pdf && kind !== "pjc", "Confira o formato do arquivo fictício.");
  return { bytes, mime: "application/pdf" };
}
function store(db: DatabaseSync, data: Attachment) {
  if (data === "example") return data;
  const id = randomUUID();
  db.prepare("insert into attachments values(?,?,?)").run(
    id,
    data.mime,
    data.bytes,
  );
  return id;
}
const batch = z.array(requestSchema).min(1).max(30);
export async function emitBatch(_: Result, form: FormData): Promise<Result> {
  try {
    const actor = await viewer();
    check(actor.role === "client", "Somente o advogado pode pedir orçamentos.");
    const parsed = batch.safeParse(JSON.parse(String(form.get("requests"))));
    check(
      parsed.success,
      parsed.error?.issues[0]?.message || "Confira os processos.",
    );
    const requests = parsed.data;
    check(
      new Set(requests.map((d) => d.number)).size === requests.length,
      "Evite repetir o mesmo processo no lote.",
    );
    const prior = await Promise.all(
      requests.map((d, i) =>
        d.source === "new" ? null : upload(form, "prior" + i, "prior"),
      ),
    );
    const ids = transaction((book, db) => {
      const now = clock(),
        at = new Date().toISOString();
      const inputs = requests.map((request) => ({
        request,
        fee: origin(book, actor, request),
      }));
      const lines = simulate(
        inputs,
        existingLoad(book.orders, now, book.settings),
        now,
        book.settings,
      );
      check(
        JSON.stringify(
          lines.map((l) => [l.total, l.day, l.version, l.issue]),
        ) === form.get("check"),
        "A agenda ou tabela mudou. Atualize a simulação para continuar.",
      );
      const result: string[] = [];
      for (const [i, d] of requests.entries()) {
        const line = lines[i];
        check(
          !line.issue || form.get("review") === "on",
          "Confira as opções de entrega ou solicite análise do André.",
        );
        const id = "MAR-" + String(book.orders.length + 1).padStart(3, "0");
        const row = makeEntry(
          id,
          actor,
          d,
          line,
          inputs[i].fee,
          book.clients[actor.id],
          at,
        );
        if (prior[i]) row.files.prior = store(db, prior[i]!);
        result.push(id);
        book.orders.unshift(row);
      }
      return result;
    });
    return done(
      "Pedidos registrados.",
      ids.length === 1 ? "/app/processos/" + ids[0] : "/app?lote=" + ids.length,
    );
  } catch (e) {
    return problem(e);
  }
}
function reassess(book: Book, row: Entry, d: RequestData, fee: number | null) {
  const now = clock();
  return simulate(
    [{ request: d, fee }],
    existingLoad(book.orders, now, book.settings, row.id),
    now,
    book.settings,
  )[0];
}
function version(row: Entry, line: Line, at: string, reason: string) {
  (row.previous ??= []).push({ line: row.line, reason });
  row.line = line;
  row.revision++;
  row.history.push({ time: at, label: "Proposta revisada · " + reason });
}
const money = (value: FormDataEntryValue | null) => {
  const raw = String(value).trim().replace(",", ".");
  check(/^\d{1,7}(\.\d{1,2})?$/.test(raw), "Informe um valor válido em reais.");
  return Math.round(Number(raw) * 100);
};
function revise(
  book: Book,
  row: Entry,
  actor: Person,
  form: FormData,
  at: string,
) {
  const resolving = row.facts.state === "awaiting_triage";
  check(
    actor.role === "calculator" &&
      !row.facts.quoteAccepted &&
      (resolving || row.facts.state === "quoted"),
    "A proposta não permite alteração.",
  );
  const reason = String(form.get("note") || "")
    .trim()
    .slice(0, 500);
  check(reason, "Informe o motivo do ajuste.");
  const d = { ...row.request };
  if (resolving) {
    if (row.line.deadlineCheck && row.line.deadlineCheck !== d.due) {
      check(
        form.has("deadlineChecked"),
        "Confira a divergência com o prazo processual.",
      );
      row.checkedNotice = d.notice;
      d.notice = "";
    }
    const selected = form.get("source");
    if (d.source === "unknown" || (d.source === "own" && row.fee === null)) {
      check(
        selected === "external" || selected === "own",
        "Confira a origem do trabalho.",
      );
      d.source = selected;
      if (selected === "own") {
        const prior = book.orders.find(
          (o) =>
            o.id === form.get("parent") &&
            o.owner === row.owner &&
            o.request.number === d.number &&
            o.delivered,
        );
        check(
          prior,
          "Vincule uma entrega anterior do mesmo advogado e processo.",
        );
        d.parent = prior.id;
        row.fee = prior.originalFee ?? money(form.get("fee"));
      } else {
        d.parent = "";
        row.fee = null;
      }
    }
    d.desired = String(form.get("desired"));
    check(
      requestSchema.safeParse(d).success,
      "Confira os dados do novo prazo.",
    );
  }
  const quote = reassess(book, row, d, row.fee);
  check(!quote.issue, quote.issue);
  if (!resolving) {
    const total = money(form.get("amount"));
    check(
      total >= book.settings.floor && d.source !== "own",
      "Confira o piso e as condições do contrato.",
    );
    quote.items.push({
      label: "Ajuste · " + reason,
      cents: total - quote.total,
    });
    quote.total = total;
    quote.deposit = Math.ceil(total / 2);
  }
  version(row, quote, at, reason);
  row.request = d;
  row.facts.state = "quoted";
  row.exempt = book.clients[row.owner].end || quote.total === 0;
  row.facts.hasContract = row.exempt;
}
export async function changeOrder(_: Result, form: FormData): Promise<Result> {
  try {
    const actor = await viewer();
    const operation = z.enum(actionNames).parse(form.get("operation"));
    const file =
      operation === "receipt" || operation === "document"
        ? await upload(form, "file", operation)
        : null;
    const deliveries =
      operation === "deliver"
        ? await Promise.all(
            (["calculation", "opinion", "pjc"] as const).map((k) =>
              upload(form, k, k),
            ),
          )
        : null;
    const message = transaction((book, db) => {
      const row = book.orders.find((o) => o.id === form.get("id"));
      check(row && belongs(row, actor), "Pedido indisponível.");
      check(
        row.revision === Number(form.get("revision")),
        "Este pedido mudou. Atualize a página.",
      );
      const at = new Date().toISOString();
      if (operation === "resolve" || operation === "revise") {
        revise(book, row, actor, form, at);
        return "Nova versão criada. O advogado pode conferir a proposta.";
      }
      if (operation === "accept") {
        check(
          form.get("agree") === "on" &&
            actor.role === "client" &&
            row.facts.state === "quoted",
          "Confirme a proposta e as condições.",
        );
        const next = reassess(book, row, row.request, row.fee);
        if (next.issue) {
          version(
            row,
            next,
            at,
            "Disponibilidade alterada. Conferência necessária.",
          );
          row.facts.state = "awaiting_triage";
          return "A data ficou indisponível. O pedido foi encaminhado ao André sem aceite.";
        }
        // Preservar o ajuste comercial explícito. Revalidar capacidade antes de reservar.
        if (
          !row.line.items.some((i) => i.label.startsWith("Ajuste")) &&
          (next.total !== row.line.total || next.version !== row.line.version)
        ) {
          row.exempt = book.clients[row.owner].end || next.total === 0;
          row.originalFee = book.clients[row.owner].fee;
          row.facts.hasContract = row.exempt;
          version(
            row,
            next,
            at,
            "Atualização de agenda ou preço antes do aceite",
          );
          return (
            "A agenda mudou. Confira o novo valor de " +
            formatMoney(next.total) +
            " antes de aceitar."
          );
        }
        row.line.slots = next.slots;
        row.line.internal = next.internal;
      }
      advance(row, actor, operation, {
        at,
        day: clock().today,
        file: file ? store(db, file) : undefined,
        amount: operation === "confirm" ? money(form.get("amount")) : undefined,
        reviewed: form.get("reviewed") === "on",
        note: String(form.get("note") || "")
          .trim()
          .slice(0, 500),
        deliverables: deliveries
          ? {
              calculation: store(db, deliveries[0]),
              opinion: store(db, deliveries[1]),
              pjc: store(db, deliveries[2]),
            }
          : undefined,
      });
      return row.history.at(-1)!.label;
    });
    return done(message);
  } catch (e) {
    return problem(e);
  }
}
export async function configure(_: Result, form: FormData): Promise<Result> {
  try {
    const actor = await viewer();
    check(
      actor.role === "calculator",
      "Apenas o André pode alterar as regras.",
    );
    transaction((book) => {
      const cfg = book.settings;
      check(
        cfg.version === Number(form.get("version")),
        "Recarregue a tabela atual.",
      );
      if (form.get("client")) {
        const c = book.clients[String(form.get("client"))];
        check(
          c && Object.hasOwn(book.clients, String(form.get("client"))),
          "Cliente indisponível.",
        );
        c.end = form.has("end");
        c.fee = form.has("unknown") ? null : money(form.get("fee"));
      } else {
        for (const field of [
          "minutes",
          "cutoff",
          "slack",
          "busyPercent",
        ] as const)
          cfg[field] = Number(form.get(field));
        cfg.floor = money(form.get("floor"));
        cfg.returnFee = money(form.get("returnFee"));
        cfg.suspension = String(form.get("suspension") || "");
        for (const [name, service] of Object.entries(cfg.services)) {
          service.minutes = Number(form.get(name + "-minutes"));
          service.base = money(form.get(name + "-base"));
          service.rush = Number(form.get(name + "-rush"));
        }
      }
      cfg.version++;
      check(
        settingsSchema.safeParse(cfg).success,
        "Confira os limites do calendário e da tabela.",
      );
    });
    return done("Condições salvas. Os pedidos já aceitos foram preservados.");
  } catch (e) {
    return problem(e);
  }
}
