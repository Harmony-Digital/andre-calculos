import { env } from "node:process";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";
import type { Database } from "./database.types";

// A API Node de pages/api não executa no contexto react-server. No App Router
// use sempre ./admin, que também protege a fronteira com Client Components.
// A autorização de cada operação deve preceder a criação do cliente.
export function createSystemClient() {
  if (typeof window !== "undefined") throw new Error("Acesso indisponível.");
  const config = supabaseConfig();
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !key) throw new Error("Operação de sistema indisponível.");
  return createClient<Database>(config.url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
