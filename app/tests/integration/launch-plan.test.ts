import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { provisionLocalUser } from "../../scripts/provision-local-user";
import { localSystem, removeLocalUser } from "../e2e/local-helper";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const password = process.env.ANDRE_TEST_PASSWORD;
if (
  process.env.ANDRE_LOCAL_TESTS !== "1" ||
  url !== "http://127.0.0.1:54321" ||
  !key ||
  !password
)
  throw new Error("Planejamento é testado somente no Supabase local do André.");

const client = () =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const roles = ["calculator", "otherCalculator", "client", "admin"] as const;
type FixtureRole = (typeof roles)[number];
const sessions = {} as Record<FixtureRole, SupabaseClient>;
const identities = {} as Record<FixtureRole, { id: string; email: string }>;
const cleanupIds: string[] = [];
const system = localSystem();
const save = (
  session: SupabaseClient,
  task: string,
  status: string,
  revision: number,
) =>
  session.rpc("save_launch_task_progress", {
    target_task: task,
    new_status: status,
    expected_revision: revision,
  });

beforeAll(async () => {
  for (const role of roles) {
    const email = `launch-${randomUUID()}@exemplo.com`;
    const created = await provisionLocalUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Pessoa fictícia do planejamento" },
    });
    const id = created.data.user?.id;
    if (!id || !/^[0-9a-f-]{36}$/.test(id))
      throw new Error("Não foi possível preparar a pessoa fictícia.");
    cleanupIds.push(id);
    identities[role] = { id, email };
    const profileRole = role === "otherCalculator" ? "calculator" : role;
    // O teste nunca concede papéis por metadados ou por uma sessão do portal.
    // A fixture é exclusiva do contêiner local, conferido pelo provisionador.
    execFileSync(
      "docker",
      [
        "exec",
        "-i",
        "supabase_db_andre-calculos",
        "psql",
        "-U",
        "postgres",
        "-d",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
      ],
      {
        input: `update public.profiles set role='${profileRole}' where id='${id}';`,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    sessions[role] = client();
    const login = await sessions[role].auth.signInWithPassword({
      email,
      password,
    });
    if (login.error) throw new Error("Login da fixture não concluído.");
  }
}, 30000);

afterAll(async () => {
  await Promise.all(
    Object.values(sessions).map((session) =>
      session.auth.signOut({ scope: "local" }),
    ),
  );
  for (const id of cleanupIds) await removeLocalUser(id);
}, 30000);

describe("Planejamento de lançamento exclusivo do calculista", () => {
  it("mantém a referência inicial sem criar progresso quando não há mudança", async () => {
    const result = await save(sessions.calculator, "product-demo", "done", 0);
    expect(result.error).toBeNull();
    expect(result.data).toEqual([
      { task_key: "product-demo", status: "done", revision: 0 },
    ]);
    const stored = await sessions.calculator
      .from("launch_task_progress")
      .select("task_key")
      .eq("task_key", "product-demo");
    expect(stored.error).toBeNull();
    expect(stored.data).toEqual([]);
  });

  it("salva a situação por proprietário, persiste em novo login e registra auditoria", async () => {
    const saved = await save(sessions.calculator, "brand-briefing", "doing", 0);
    expect(saved.error).toBeNull();
    expect(saved.data).toEqual([
      { task_key: "brand-briefing", status: "doing", revision: 1 },
    ]);
    const reconnected = client();
    try {
      const login = await reconnected.auth.signInWithPassword({
        email: identities.calculator.email,
        password,
      });
      if (login.error) throw new Error("Reconexão da fixture não concluída.");
      const persisted = await reconnected
        .from("launch_task_progress")
        .select("owner_id,task_key,status,revision")
        .eq("task_key", "brand-briefing")
        .single();
      expect(persisted.error).toBeNull();
      expect(persisted.data).toEqual({
        owner_id: identities.calculator.id,
        task_key: "brand-briefing",
        status: "doing",
        revision: 1,
      });
    } finally {
      await reconnected.auth.signOut({ scope: "local" });
    }
    const audit = await system
      .from("audit_log")
      .select("target_type,target_id")
      .eq("actor_id", identities.calculator.id)
      .eq("action", "launch_task_moved");
    expect(audit.error).toBeNull();
    expect(audit.data).toHaveLength(1);
    expect(audit.data?.[0]).toMatchObject({
      target_type: "launch_task_change",
    });
    expect(audit.data?.[0]?.target_id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("atualiza com revisão atual, recusa revisão antiga e não duplica uma repetição", async () => {
    expect(
      (await save(sessions.calculator, "identity-logo", "doing", 0)).error,
    ).toBeNull();
    const moved = await save(sessions.calculator, "identity-logo", "done", 1);
    expect(moved.error).toBeNull();
    expect(moved.data?.[0]?.revision).toBe(2);
    const before = await system
      .from("audit_log")
      .select("id", { count: "exact" })
      .eq("actor_id", identities.calculator.id)
      .eq("action", "launch_task_moved");
    const repeated = await save(
      sessions.calculator,
      "identity-logo",
      "done",
      2,
    );
    expect(repeated.error).toBeNull();
    expect(repeated.data).toEqual(moved.data);
    const stale = await save(sessions.calculator, "identity-logo", "todo", 1);
    expect(stale.error?.code).toBe("PT409");
    const after = await system
      .from("audit_log")
      .select("id", { count: "exact" })
      .eq("actor_id", identities.calculator.id)
      .eq("action", "launch_task_moved");
    expect(before.error).toBeNull();
    expect(after.error).toBeNull();
    expect(after.count).toBe(before.count);
  });

  it("aceita somente uma mudança concorrente na primeira gravação", async () => {
    const attempts = await Promise.all([
      save(sessions.calculator, "brand-names", "doing", 0),
      save(sessions.calculator, "brand-names", "done", 0),
    ]);
    const accepted = attempts.filter((attempt) => !attempt.error);
    const rejected = attempts.filter((attempt) => attempt.error);
    expect(accepted).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].error?.code).toBe("PT409");
    const persisted = await sessions.calculator
      .from("launch_task_progress")
      .select("task_key,status,revision")
      .eq("task_key", "brand-names")
      .single();
    expect(persisted.error).toBeNull();
    expect(persisted.data).toEqual(accepted[0].data?.[0]);
    expect(persisted.data?.revision).toBe(1);
  });

  it("isola calculistas e nega leitura e alteração a cliente, administrador, anônimo e serviço", async () => {
    expect(
      (await save(sessions.calculator, "sales-prices", "doing", 0)).error,
    ).toBeNull();
    for (const role of ["otherCalculator", "client", "admin"] as const) {
      const read = await sessions[role]
        .from("launch_task_progress")
        .select("task_key")
        .eq("owner_id", identities.calculator.id);
      expect(read.error).toBeNull();
      expect(read.data).toEqual([]);
    }
    for (const role of ["client", "admin"] as const)
      expect(
        (await save(sessions[role], "sales-prices", "done", 0)).error,
      ).not.toBeNull();
    for (const session of [client(), system]) {
      expect(
        (await session.from("launch_task_progress").select("task_key")).error
          ?.code,
      ).toBe("42501");
      expect((await save(session, "sales-prices", "done", 0)).error?.code).toBe(
        "42501",
      );
    }
    const otherSaved = await save(
      sessions.otherCalculator,
      "sales-prices",
      "done",
      0,
    );
    expect(otherSaved.error).toBeNull();
    const own = await sessions.calculator
      .from("launch_task_progress")
      .select("status")
      .eq("task_key", "sales-prices")
      .single();
    expect(own.data?.status).toBe("doing");
  });

  it("proíbe CRUD direto e rejeita chaves, situações e revisões inválidas", async () => {
    const session = sessions.calculator;
    const inserted = await session.from("launch_task_progress").insert({
      owner_id: identities.calculator.id,
      task_key: "product-support",
      status: "done",
      revision: 1,
    });
    const updated = await session
      .from("launch_task_progress")
      .update({ status: "done" })
      .eq("owner_id", identities.calculator.id);
    const deleted = await session
      .from("launch_task_progress")
      .delete()
      .eq("owner_id", identities.calculator.id);
    for (const mutation of [inserted, updated, deleted])
      expect(mutation.error?.code).toBe("42501");
    for (const [task, status, revision] of [
      ["fora-do-catalogo", "doing", 0],
      ["product-support", "approved", 0],
      ["product-support", "doing", -1],
    ] as const)
      expect(
        (await save(session, task, status, revision)).error,
      ).not.toBeNull();
    const unchanged = await session
      .from("launch_task_progress")
      .select("task_key")
      .eq("task_key", "product-support");
    expect(unchanged.data).toEqual([]);
  });
});
