import { reviewMode } from "@/modules/review/repository";
import { requireRole } from "@/modules/auth/session";
import { TrainingGuide } from "@/components/training-guide";

export default async function HowItWorksPage() {
  await requireRole(["calculator"]);
  return <TrainingGuide review={reviewMode()} />;
}
