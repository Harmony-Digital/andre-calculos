import { expect, it } from "vitest";
import { launchCatalog, launchGroups } from "./catalog";
import { parseLaunchMove } from "./forms";
import { launchStatuses } from "./types";
const form = (patch: Record<string, string> = {}) => {
  const value = new FormData();
  for (const [key, item] of Object.entries({
    taskKey: "brand-briefing",
    status: "doing",
    revision: "0",
    ...patch,
  }))
    value.set(key, item);
  return value;
};
it.each(launchStatuses)(
  "aceita a situação %s e preserva a revisão enviada",
  (status) => {
    expect(parseLaunchMove(form({ status, revision: "12" }))).toMatchObject({
      success: true,
      data: { taskKey: "brand-briefing", status, revision: 12 },
    });
  },
);
const invalidPatches: Record<string, string>[] = [
  { taskKey: "tarefa-nao-cadastrada" },
  { status: "approved" },
  { status: "" },
  { revision: "-1" },
  { revision: "1.5" },
  { revision: "2147483646" },
  { revision: "1e2" },
];
it.each(invalidPatches)(
  "recusa entradas fora do catálogo ou da revisão: %o",
  (patch) => {
    expect(parseLaunchMove(form(patch)).success).toBe(false);
  },
);
it("recusa campos repetidos ou ausentes sem escolher silenciosamente uma versão", () => {
  const repeated = form();
  repeated.append("status", "done");
  expect(parseLaunchMove(repeated).success).toBe(false);
  const missing = form();
  missing.delete("taskKey");
  expect(parseLaunchMove(missing).success).toBe(false);
});
it("ignora propriedades estranhas sem aceitar totais, papéis ou outro proprietário", () => {
  const result = parseLaunchMove(form({ owner_id: "outro", role: "admin" }));
  expect(result).toMatchObject({ success: true });
  if (result.success)
    expect(Object.keys(result.data).sort()).toEqual([
      "revision",
      "status",
      "taskKey",
    ]);
});
it("mantém catálogo coerente, agrupado e sem referências de dependência quebradas", () => {
  const keys = new Set(launchCatalog.map((task) => task.key));
  const groups = new Set(launchGroups.map((group) => group.key));
  expect(keys.size).toBe(launchCatalog.length);
  expect(launchCatalog).toHaveLength(30);
  for (const task of launchCatalog) {
    expect(groups.has(task.group)).toBe(true);
    expect(task.checklist.length).toBeGreaterThan(1);
    for (const dependency of task.dependsOn ?? []) {
      expect(keys.has(dependency)).toBe(true);
      expect(dependency).not.toBe(task.key);
    }
  }
  expect(
    launchCatalog
      .filter((task) => task.initialStatus === "done")
      .map((task) => task.key),
  ).toEqual(["product-demo"]);
  expect(
    launchCatalog.filter((task) => task.initialStatus === "doing"),
  ).toEqual([]);
});
