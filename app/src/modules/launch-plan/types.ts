export const launchStatuses = ["todo", "doing", "done"] as const;
export type LaunchStatus = (typeof launchStatuses)[number];
export const launchStatusLabels: Record<LaunchStatus, string> = {
  todo: "A fazer",
  doing: "Fazendo",
  done: "Feito",
};
export type LaunchGroupKey =
  "brand" | "identity" | "product" | "sales" | "marketing" | "launch";
export type LaunchCatalogTask = {
  key: string;
  title: string;
  description: string;
  group: LaunchGroupKey;
  checklist: string[];
  initialStatus: LaunchStatus;
  ownerLabel: "André" | "Harmony" | "André e Harmony";
  dependsOn?: string[];
};
export type LaunchTask = LaunchCatalogTask & {
  status: LaunchStatus;
  revision: number;
};
export type LaunchPlanData = { tasks: LaunchTask[]; error?: string };
export type LaunchActionState = {
  success?: boolean;
  message?: string;
  task?: { key: string; status: LaunchStatus; revision: number };
};
