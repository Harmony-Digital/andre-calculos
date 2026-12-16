import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { GET } from "./route";

const run = vi.hoisted(() => vi.fn());
vi.mock("@/modules/notifications/process-pending", () => ({
  processPending: run,
}));
const auth = "Bearer ficticio-apenas-para-testes";
function request(token = auth, extra = "", origin = "http://127.0.0.1:3000") {
  return new Request(origin + "/api/cron/notifications" + extra, {
    headers: { authorization: token },
  });
}
const batch = {
  mode: "simulation",
  configured: true,
  paused: false,
  accepted: 2,
  retryable: 1,
  rejected: 0,
  held: 0,
  cancelled: 1,
  recipient: "dado privado",
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-16T00:00:00Z"));
  vi.stubEnv("CRON_SECRET", auth.slice(7));
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("ANDRE_LOCAL_TESTS", "1");
  for (const key of [
    "VERCEL",
    "VERCEL_ENV",
    "ANDRE_VALIDATION_MODE",
    "ANDRE_LOCAL_REVIEW",
  ])
    vi.stubEnv(key, undefined);
  run.mockReset().mockResolvedValue(batch);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("recusa credencial ausente, fraca, de tamanho errado ou com conteúdo diferente", async () => {
  for (const token of ["", auth + "x", auth.slice(0, -1) + "a"]) {
    expect((await GET(request(token))).status).toBe(401);
  }
  for (const value of [undefined, "curta", " ".repeat(21)]) {
    vi.stubEnv("CRON_SECRET", value);
    expect((await GET(request())).status).toBe(503);
  }
  expect(run).not.toHaveBeenCalled();
});
it("não aceita parâmetros, destinatários ou endereço externo", async () => {
  expect((await GET(request(auth, "?channel=whatsapp"))).status).toBe(400);
  expect(
    (await GET(request(auth, "", "https://project-rucji.vercel.app"))).status,
  ).toBe(503);
  expect(run).not.toHaveBeenCalled();
});
it("aceita a origem local normalizada pelo Next e recusa Host externo", async () => {
  const local = request(auth, "", "http://localhost:3000");
  local.headers.set("host", "127.0.0.1:3000");
  expect((await GET(local)).status).toBe(200);
  local.headers.set("host", "project-rucji.vercel.app");
  expect((await GET(local)).status).toBe(503);
  expect(run).toHaveBeenCalledTimes(2);
});
it.each([
  ["ANDRE_LOCAL_TESTS", "0"],
  ["VERCEL", "1"],
  ["VERCEL_ENV", "production"],
  ["ANDRE_VALIDATION_MODE", "1"],
  ["ANDRE_LOCAL_REVIEW", "1"],
  ["NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co"],
])("recusa simulação com %s fora do ambiente permitido", async (key, value) => {
  vi.stubEnv(key, value);
  const response = await GET(request());
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(run).not.toHaveBeenCalled();
});
it("limita os canais e a quantidade, repete a reserva por janela e retorna somente contagens", async () => {
  const res = await GET(request());
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    mode: "simulation",
    accepted: 4,
    retryable: 2,
    rejected: 0,
    cancelled: 2,
    held: 0,
  });
  const [a, b] = run.mock.calls.map(([x]) => x);
  expect(a).toEqual({
    runId: z.uuid().parse(a.runId),
    mode: "simulation",
    channel: "email",
    limit: 10,
  });
  expect(b).toEqual({
    ...a,
    runId: z.uuid().parse(b.runId),
    channel: "whatsapp",
  });
  expect(a.runId).not.toBe(b.runId);
  vi.advanceTimersByTime(299999);
  await GET(request());
  expect(run.mock.calls.slice(2, 4)).toEqual([[a], [b]]);
  vi.advanceTimersByTime(1);
  await GET(request());
  expect(run.mock.calls[4][0].runId).not.toBe(a.runId);
});
it("interrompe no primeiro resultado incerto sem expor dados nem consumir o outro canal", async () => {
  run.mockResolvedValueOnce({ ...batch, paused: true });
  expect((await GET(request())).status).toBe(503);
  expect(run).toHaveBeenCalledTimes(1);
  run.mockRejectedValueOnce(new Error("conteúdo privado"));
  const response = await GET(request());
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "notification_run_failed" });
  expect(run).toHaveBeenCalledTimes(2);
});
