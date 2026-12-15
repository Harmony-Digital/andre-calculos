import "server-only";
import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { clock } from "./planner";
import { people, seed, type Book, type Person } from "./workflow";
export function localMode() {
  return (
    process.env.ANDRE_LOCAL_REVIEW === "1" &&
    !process.env.VERCEL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.APP_BASE_URL === "http://127.0.0.1:3000"
  );
}
export async function localRequest(write = false) {
  if (!localMode()) return false;
  const h = await headers();
  const host = "127.0.0.1:3000";
  return (
    h.get("host") === host &&
    (!h.has("x-forwarded-host") || h.get("x-forwarded-host") === host) &&
    (!write || h.get("origin") === "http://" + host)
  );
}
function connect() {
  if (!localMode()) throw Error("Demonstração local desativada.");
  const folder = resolve(process.cwd(), "../.data/revisao-portal");
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(
    resolve(
      folder,
      process.env.ANDRE_REVIEW_TEST === "1" ? "teste.sqlite" : "portal.sqlite",
    ),
  );
  db.exec(
    "pragma busy_timeout=3000; create table if not exists portal(id integer primary key, content text); create table if not exists sessions(id text primary key, persona text, expires integer); create table if not exists attachments(id text primary key, mime text, bytes blob);",
  );
  return db;
}
export function transaction<T>(work: (book: Book, db: DatabaseSync) => T) {
  const db = connect();
  try {
    db.exec("begin immediate");
    const old = db
      .prepare("select content from portal where id=1")
      .get()?.content;
    const book: Book = old
      ? JSON.parse(String(old))
      : seed(clock(), new Date().toISOString());
    const result = work(book, db);
    const data = JSON.stringify(book);
    if (old !== data)
      db.prepare("insert or replace into portal values(1,?)").run(data);
    db.exec("commit");
    return result;
  } finally {
    db.close();
  }
}
const key = "andre-local-review";
const digest = (id: string) => createHash("sha256").update(id).digest("hex");
export async function changeSession(persona?: keyof typeof people) {
  if (!(await localRequest(true))) throw Error("Origem indisponível.");
  const store = await cookies(),
    old = store.get(key)?.value,
    token = randomBytes(32).toString("hex");
  const db = connect();
  try {
    db.prepare("delete from sessions where expires < ? or id=?").run(
      Date.now(),
      digest(old || ""),
    );
    if (persona)
      db.prepare("insert into sessions values(?,?,?)").run(
        digest(token),
        persona,
        Date.now() + 86400000,
      );
  } finally {
    db.close();
  }
  if (persona)
    store.set(key, token, {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      maxAge: 86400,
    });
  else store.delete(key);
}
export async function currentPerson(): Promise<Person | null> {
  if (!(await localRequest())) return null;
  const token = (await cookies()).get(key)?.value;
  if (!token) return null;
  const db = connect();
  try {
    const row = db
      .prepare("select persona from sessions where id=? and expires>?")
      .get(digest(token), Date.now());
    return row ? people[row.persona as keyof typeof people] : null;
  } finally {
    db.close();
  }
}
export async function localProfile() {
  const person = await currentPerson();
  if (!person) return null;
  return {
    user: { id: person.id, email: person.id + "@validacao.invalid" },
    profile: {
      id: person.id,
      role: person.role,
      full_name: person.name,
      phone: null,
      oab_state: null,
      oab_number: null,
    },
  };
}
