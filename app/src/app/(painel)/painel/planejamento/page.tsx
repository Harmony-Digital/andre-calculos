import { requireRole } from "@/modules/auth/session";
import { getLaunchPlan } from "@/modules/launch-plan/queries";
import { LaunchPlanBoard } from "@/components/launch-plan-board";

export default async function LaunchPlanningPage() {
  await requireRole(["calculator"]);
  const data = await getLaunchPlan();
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Preparação do lançamento</span>
          <h1>Planejamento</h1>
          <p>Organize o que falta para levar a plataforma aos advogados.</p>
        </div>
      </div>
      <LaunchPlanBoard initialTasks={data.tasks} error={data.error} />
    </>
  );
}
