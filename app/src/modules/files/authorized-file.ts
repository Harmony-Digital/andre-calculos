import "server-only";
import { z } from "zod";
import { getSessionProfile } from "@/modules/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { authorizeFile } from "./file-grant";

export async function getAuthorizedFile(
  id: string,
  action: "file_view" | "file_download",
) {
  try {
    const session = await getSessionProfile();
    if (
      !session ||
      !["client", "calculator"].includes(session.profile.role) ||
      !z.uuid().safeParse(id).success
    )
      return null;
    const supabase = await createSessionClient();
    return await authorizeFile(supabase, id, action);
  } catch {
    return null;
  }
}
