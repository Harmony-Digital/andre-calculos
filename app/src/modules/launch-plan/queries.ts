import { localMode, transaction } from "@/modules/review/local";
import "server-only";
import { authorize } from "@/modules/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { launchCatalog } from "./catalog";
import { launchStatuses, type LaunchPlanData } from "./types";

export async function getLaunchPlan(): Promise<LaunchPlanData> {
  const { user } = await authorize(["calculator"]);
  const tasks = launchCatalog.map((task) => ({
    ...task,
    status: task.initialStatus,
    revision: 0,
  }));
  if (localMode())
    return transaction((book) => ({
      tasks: tasks.map((task) => ({ ...task, ...book.planning[task.key] })),
    }));
  try {
    const db = await createSessionClient();
    const result = await db
      .from("launch_task_progress")
      .select("task_key,status,revision")
      .eq("owner_id", user.id);
    if (result.error || !result.data)
      throw new Error("launch_plan_unavailable");
    const rows = new Map(result.data.map((row) => [row.task_key, row]));
    return {
      tasks: tasks.map((task) => {
        const row = rows.get(task.key);
        if (!row) return task;
        if (
          !launchStatuses.includes(
            row.status as (typeof launchStatuses)[number],
          ) ||
          !Number.isInteger(row.revision) ||
          row.revision < 1
        )
          throw new Error("launch_plan_unavailable");
        return {
          ...task,
          status: row.status as (typeof launchStatuses)[number],
          revision: row.revision,
        };
      }),
    };
  } catch {
    return {
      tasks,
      error:
        "Não foi possível carregar seu progresso. As tarefas abaixo são a referência inicial; as alterações estão desabilitadas até restabelecer a conexão.",
    };
  }
}
