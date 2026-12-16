import { createHash, timingSafeEqual } from "node:crypto";
import { processPending } from "@/modules/notifications/process-pending";

export const runtime = "nodejs";

const reply = (body: object, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// O mesmo canal na mesma janela de cinco minutos reutiliza a reserva e os recibos.
function runId(channel: string, windowIndex: number) {
  const id = createHash("sha256")
    .update(`andre-calculos/notifications/local/${channel}/${windowIndex}`)
    .digest();
  id[6] = (id[6] & 0x0f) | 0x80;
  id[8] = (id[8] & 0x3f) | 0x80;
  const hex = id.toString("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join("-");
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.trim().length < 16)
    return reply({ error: "cron_not_configured" }, 503);
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return reply({ error: "unauthorized" }, 401);
  const url = new URL(request.url);
  if (url.search) return reply({ error: "unsupported_parameters" }, 400);
  // O Next normaliza 127.0.0.1 para localhost mesmo com Host numérico.
  const host = request.headers.get("host") ?? url.host;
  // Não consuma notificações hospedadas com o transporte de simulação.
  if (
    process.env.VERCEL ||
    process.env.VERCEL_ENV ||
    process.env.ANDRE_VALIDATION_MODE ||
    process.env.ANDRE_LOCAL_REVIEW ||
    process.env.ANDRE_LOCAL_TESTS !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321" ||
    !["http://127.0.0.1:3000", "http://localhost:3000"].includes(url.origin) ||
    !["127.0.0.1:3000", "localhost:3000"].includes(host)
  )
    return reply({ error: "notification_transport_disabled" }, 503);
  const windowIndex = Math.floor(Date.now() / 300000);
  try {
    const totals = {
      accepted: 0,
      retryable: 0,
      rejected: 0,
      cancelled: 0,
      held: 0,
    };
    for (const channel of ["email", "whatsapp"] as const) {
      const batch = await processPending({
        mode: "simulation",
        channel,
        limit: 10,
        runId: runId(channel, windowIndex),
      });
      if (
        !batch.configured ||
        batch.paused ||
        batch.held ||
        batch.mode !== "simulation"
      )
        return reply({ error: "notification_run_paused" }, 503);
      totals.accepted += batch.accepted;
      totals.retryable += batch.retryable;
      totals.rejected += batch.rejected;
      totals.cancelled += batch.cancelled;
      totals.held += batch.held;
    }
    return reply({ mode: "simulation", ...totals }, 200);
  } catch {
    return reply({ error: "notification_run_failed" }, 503);
  }
}
