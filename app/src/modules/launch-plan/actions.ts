"use server";
import { localRequest, transaction } from "@/modules/review/local";
import { revalidatePath } from "next/cache";
import { authorize } from "@/modules/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { parseLaunchMove } from "./forms";
import {
  launchStatuses,
  type LaunchActionState,
  type LaunchStatus,
} from "./types";
export type { LaunchActionState } from "./types";

export async function moveLaunchTask(
  _previous: LaunchActionState,
  form: FormData,
): Promise<LaunchActionState> {
  await authorize(["calculator"]);
  const parsed = parseLaunchMove(form);
  if (!parsed.success)
    return {
      success: false,
      message: "Confira a tarefa e a situação antes de salvar.",
    };
  try {
    if (await localRequest(true)) {
      const { taskKey: key, status, revision } = parsed.data;
      const result = transaction((book) => {
        if ((book.planning[key]?.revision ?? 0) !== revision)
          return {
            success: false,
            message: "A tarefa mudou. Recarregue o planejamento.",
          };
        const task = (book.planning[key] = { status, revision: revision + 1 });
        return {
          success: true,
          message: "Situação da tarefa salva.",
          task: { key, ...task },
        };
      });
      revalidatePath("/painel/planejamento");
      return result;
    }
    const db = await createSessionClient();
    const { taskKey, status, revision } = parsed.data;
    const saved = await db.rpc("save_launch_task_progress", {
      target_task: taskKey,
      new_status: status,
      expected_revision: revision,
    });
    if (saved.error)
      return {
        success: false,
        message:
          saved.error.code === "PT409"
            ? "Esta tarefa mudou em outra sessão. Recarregue o planejamento e tente novamente."
            : "Não foi possível confirmar o salvamento. Recarregue o planejamento para conferir antes de tentar novamente.",
      };
    const row = saved.data?.[0];
    if (
      !row ||
      row.task_key !== taskKey ||
      !launchStatuses.includes(row.status as LaunchStatus) ||
      !Number.isInteger(row.revision)
    )
      return {
        success: false,
        message:
          "Não foi possível confirmar a alteração. Recarregue o planejamento para conferir a situação salva.",
      };
    revalidatePath("/painel/planejamento");
    return {
      success: true,
      message: "Situação da tarefa salva.",
      task: {
        key: row.task_key,
        status: row.status as LaunchStatus,
        revision: row.revision,
      },
    };
  } catch {
    return {
      success: false,
      message:
        "Não foi possível confirmar o salvamento. Recarregue o planejamento para conferir antes de tentar novamente.",
    };
  }
}
