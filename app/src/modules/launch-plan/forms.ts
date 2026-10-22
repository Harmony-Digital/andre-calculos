import { z } from "zod";
import { launchTaskKeys } from "./catalog";
import { launchStatuses } from "./types";
const keys = new Set(launchTaskKeys);
export const launchMoveSchema = z.object({
  taskKey: z
    .string()
    .max(80)
    .refine((key) => keys.has(key), "Escolha uma tarefa do planejamento."),
  status: z.enum(launchStatuses, {
    error: "Escolha A fazer, Fazendo ou Feito.",
  }),
  revision: z
    .string()
    .regex(/^\d{1,10}$/, "Recarregue o planejamento antes de salvar.")
    .transform(Number)
    .pipe(z.number().int().min(0).max(2147483645)),
});
export function parseLaunchMove(form: FormData) {
  const input = {
    taskKey: form.get("taskKey"),
    status: form.get("status"),
    revision: form.get("revision"),
  };
  if (
    ["taskKey", "status", "revision"].some(
      (key) => form.getAll(key).length !== 1,
    )
  )
    return launchMoveSchema.safeParse({});
  return launchMoveSchema.safeParse(input);
}
