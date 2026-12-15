"use server";
import { localMode, changeSession } from "@/modules/review/local";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AuthFormState } from "@/modules/auth/forms";
import { createDemoSession } from "./demo-access";

export async function enterDemo(
  _previous: AuthFormState,
  form: FormData,
): Promise<AuthFormState> {
  if (localMode()) {
    const role = form.get("persona");
    if (
      form.getAll("persona").length !== 1 ||
      (role !== "lawyer" && role !== "calculator" && role !== "second")
    )
      return { message: "Escolha uma das visões de demonstração." };
    await changeSession(role);
    revalidatePath("/", "layout");
    redirect(role === "calculator" ? "/painel" : "/app");
  }
  const destination = await createDemoSession(form, await headers());
  if (!destination)
    return {
      message: "O acesso de demonstração está temporariamente indisponível.",
    };
  revalidatePath("/", "layout");
  redirect(destination);
}
