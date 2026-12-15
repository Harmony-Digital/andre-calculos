import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { maxFileBytes } from "./validation";
const fileMetadataSchema = z.strictObject({
  id: z.uuid().transform((value) => value.toLowerCase()),
  path: z.string().min(1).max(4096),
  name: z.string().min(1).max(255),
  mime: z.string().min(1).max(255),
  size_bytes: z.number().int().positive().max(maxFileBytes),
  upload_status: z.literal("uploaded"),
});

// Uma única decisão auditada no banco, tanto para a rota Node quanto para o download.
export async function authorizeFile(
  supabase: SupabaseClient<Database>,
  id: string,
  action: "file_view" | "file_download",
) {
  const result = await supabase.rpc("authorize_file_access", {
    target_file: id,
    access_kind: action,
  });
  const file = fileMetadataSchema.safeParse(result.data);
  if (
    result.error ||
    !file.success ||
    file.data.id !== id.toLowerCase() ||
    (action === "file_view" && file.data.mime !== "application/pdf")
  )
    return null;
  return file.data;
}
