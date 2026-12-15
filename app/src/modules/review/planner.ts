import { z } from "zod";
import { parseLaborCnj } from "@/lib/cnj";
import { calculationTypes, wageLabels } from "@/modules/checklist/v1";
import {
  addBusinessDays,
  computeDeadline,
  isBusinessDay,
  isCivilDate,
} from "@/modules/deadlines/calendar";
import { classifyComplexity } from "@/modules/orders/complexity";
import { calculatePrice } from "@/modules/quotes/pricing";
import { todayInSaoPaulo } from "@/modules/queue/queue";

export const services = {
  overtime: "Horas extras",
  severance: "Rescisão",
  unhealthy: "Insalubridade",
  other: "Outras verbas",
} as const;
export const sources = {
  new: "Novo",
  own: "Retorno do André",
  external: "Retorno de outro contador",
  unknown: "Origem a conferir",
} as const;
export const changes = {
  update: "Atualizar valores",
  include: "Incluir verba",
  remove: "Retirar verba",
  review: "Revisar cálculo",
};
export const documents = {
  none: "Sem cartões de ponto",
  spreadsheet: "Planilha pronta",
  digital: "Cartões digitais",
  handwritten: "Ponto para digitar",
};
export const settingsSchema = z.object({
  version: z.int().positive(),
  minutes: z.int().min(120).max(1440),
  cutoff: z.int().min(1).max(23),
  slack: z.int().min(1).max(10),
  busyPercent: z.int().min(0).max(90),
  floor: z.int().min(1000).max(1000000),
  returnFee: z.int().min(0).max(1000000),
  services: z.record(
    z.enum(
      Object.keys(services) as [
        keyof typeof services,
        ...(keyof typeof services)[],
      ],
    ),
    z.object({
      minutes: z.int().min(30).max(1440),
      base: z.int().min(1000).max(1000000),
      rush: z.int().min(0).max(300),
    }),
  ),
  suspension: z.union([z.literal(""), z.string().refine(isCivilDate)]),
});
export type Settings = z.infer<typeof settingsSchema>;
export const defaults: Settings = {
  version: 1,
  minutes: 600,
  cutoff: 18,
  slack: 2,
  busyPercent: 20,
  floor: 60000,
  returnFee: 18000,
  suspension: "",
  services: {
    overtime: { minutes: 180, base: 60000, rush: 67 },
    severance: { minutes: 90, base: 60000, rush: 42 },
    unhealthy: { minutes: 135, base: 70000, rush: 50 },
    other: { minutes: 120, base: 65000, rush: 45 },
  },
};
const date = z
  .string()
  .refine(
    (v) => isCivilDate(v) && v >= "2000-01-01" && v < "2100-01-01",
    "Confira a data informada.",
  );
export const requestSchema = z
  .object({
    number: z
      .string()
      .trim()
      .refine((v) => !!parseLaborCnj(v), "Confira o número CNJ trabalhista.")
      .transform((v) => parseLaborCnj(v)!.formatted),
    type: z.enum(calculationTypes),
    wages: z
      .array(
        z.enum(
          Object.keys(services) as [
            keyof typeof services,
            ...(keyof typeof services)[],
          ],
        ),
      )
      .min(1, "Marque ao menos uma verba.")
      .max(4)
      .refine((w) => new Set(w).size === w.length),
    source: z.enum(["new", "own", "external", "unknown"]),
    parent: z.string().max(55),
    change: z.enum(["update", "remove", "include", "review"]),
    doc: z.enum(["none", "digital", "handwritten", "spreadsheet"]),
    months: z.int().min(0).max(120),
    pages: z.int().min(0).max(3000),
    claimants: z.int().min(1).max(50),
    casePages: z.int().min(1).max(10000),
    desired: date,
    due: date,
    notice: z.union([z.literal(""), date]),
    act: z.enum(["challenge", "appeal", "embargo", "other"]),
    days: z.int().min(1).max(365),
    notes: z.string().trim().max(500),
  })
  .superRefine((d, ctx) => {
    if (d.doc === "handwritten" && !d.months && !d.pages)
      ctx.addIssue({
        code: "custom",
        message: "Informe meses ou páginas de ponto para digitar.",
      });
    if (d.source === "own" && !d.parent)
      ctx.addIssue({
        code: "custom",
        message: "Selecione a entrega original.",
      });
    if (d.source !== "own" && d.parent)
      ctx.addIssue({ code: "custom", message: "Revise a origem do pedido." });
    if (d.source === "new" && d.type === "update")
      ctx.addIssue({
        code: "custom",
        message: "Uma atualização exige identificar o cálculo anterior.",
      });
  });
export type RequestData = z.infer<typeof requestSchema>;
export type Clock = { today: string; hour: number };
export function clock(now = new Date()): Clock {
  return {
    today: todayInSaoPaulo(now),
    hour: Number(
      new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        hourCycle: "h23",
      }).format(now),
    ),
  };
}
export function calendar(cfg: Settings) {
  return {
    suspensions: cfg.suspension
      ? [
          {
            start: cfg.suspension,
            end: cfg.suspension,
            reason: "Suspensão de demonstração",
          },
        ]
      : [],
  };
}
export function pretty(day: string) {
  return day ? day.split("-").reverse().join("/") : "A conferir";
}
export function duration(n: number) {
  return [
    n >= 60 ? Math.floor(n / 60) + "h" : "",
    n % 60 ? (n % 60) + " min" : "",
  ]
    .filter(Boolean)
    .join(" ");
}
export function fictitiousNumber(n: number) {
  const seq = String(8000000 + (n % 1000000));
  const check = 98 - Number(BigInt(seq + "2026510999900") % BigInt(97));
  return seq + "-" + String(check).padStart(2, "0") + ".2026.5.10.9999";
}
export function example(n: number, today: string, cfg: Settings): RequestData {
  return {
    number: fictitiousNumber(n),
    type: "initial",
    wages: ["overtime"],
    source: "new",
    parent: "",
    change: "update",
    doc: "spreadsheet",
    months: 0,
    pages: 0,
    claimants: 1,
    casePages: 100,
    desired: addBusinessDays(today, 3, calendar(cfg)),
    due: addBusinessDays(today, 6 + cfg.slack, calendar(cfg)),
    notice: "",
    act: "other",
    days: 8,
    notes: "",
  };
}
export type Reservation = { day: string; minutes: number };
export type Scenario = { request: RequestData; fee: number | null };
export type Line = ReturnType<typeof price> & {
  day: string;
  internal: string;
  issue: string;
  alternative: string;
  slots: Reservation[];
  earliest: string;
  businessDays: number;
  deadlineCheck: string;
};
export type Load = Record<string, number>;
export function effort(d: RequestData, cfg: Settings) {
  const level = classifyComplexity({
    claimants: d.claimants,
    processPages: d.casePages,
    wageItems: d.wages,
    timecardFormat:
      d.doc === "handwritten"
        ? "handwritten"
        : d.doc === "digital"
          ? "digital"
          : "none",
  }).level;
  const common = 30;
  const work =
    common +
    d.wages.reduce((t, key) => t + cfg.services[key].minutes - common, 0);
  const adjusted =
    d.source === "own"
      ? Math.ceil(work * (d.change === "update" ? 0.45 : 0.7))
      : d.source === "external"
        ? Math.ceil(work * 0.85)
        : work;
  const typing =
    d.doc === "handwritten" ? Math.max(d.months * 25, d.pages * 3) : 0;
  const minutes =
    adjusted +
    typing +
    (d.doc === "digital" ? 30 : 0) +
    (d.casePages > 1000 ? 60 : 0) +
    (d.claimants - 1) * 45 +
    (d.type === "challenge" ? 30 : 0);
  return { minutes, level };
}
function price(input: Scenario, cfg: Settings, days: number, load: number) {
  const d = input.request;
  const { minutes, level } = effort(d, cfg);
  const key = d.wages.toSorted(
    (a, b) =>
      cfg.services[b].base - cfg.services[a].base ||
      cfg.services[b].rush - cfg.services[a].rush,
  )[0];
  const service = cfg.services[key];
  const contract = d.source === "own" && input.fee !== null;
  const rushRate = Math.max(...d.wages.map((k) => cfg.services[k].rush));
  const rush =
    days >= 4 ? 0 : Math.round(rushRate * [1, 0.65, 0.35, 0.15][days] * 100);
  const unit = d.months * 25 >= d.pages * 3 ? "month" : "page";
  const quote = calculatePrice(
    {
      calculationType: d.type,
      wageItems: d.wages,
      contractMonths: 0,
      timecardFormat: d.doc === "handwritten" ? "handwritten" : "none",
      timecardMonths: d.months,
      timecardPages: d.pages,
      claimants: d.claimants,
      urgency: rush > 0,
    },
    {
      version: "sim-" + cfg.version,
      isExample: true,
      base: { [d.type]: service.base },
      perWage: 12000,
      includedWages: 1,
      perContractMonth: 0,
      includedContractMonths: 0,
      perTimecardUnit: unit === "month" ? 3500 : 400,
      timecardUnit: unit,
      perExtraClaimant: 15000,
      urgencyBasisPoints: rush,
    },
  );
  const items = quote.items.flatMap((i) =>
    i.code === "wages"
      ? d.wages
          .filter((w) => w !== key)
          .map((w) => ({
            label: wageLabels[w] + " · adicional",
            cents: i.unitCents,
          }))
      : [
          {
            label: i.code === "base" ? wageLabels[key] : i.description,
            cents: i.amountCents,
          },
        ],
  );
  const extra =
    (d.casePages > 1000 ? 9000 : 0) +
    (d.doc === "digital" ? 4000 : 0) +
    (d.type === "challenge" ? 6000 : 0);
  if (extra) items.push({ label: "Análise adicional", cents: extra });
  const subtotal = quote.totalCents + extra;
  const charge = Math.round(
    (subtotal *
      (load >= 0.75
        ? cfg.busyPercent
        : load >= 0.45
          ? cfg.busyPercent / 2
          : load < 0.2
            ? -5
            : 0)) /
      100,
  );
  const total = contract ? input.fee! : Math.max(cfg.floor, subtotal + charge);
  if (contract)
    items.splice(0, items.length, {
      label: total
        ? "Retorno com tarifa contratada"
        : "Retorno incluído no contrato",
      cents: total,
    });
  else if (total !== subtotal)
    items.push({
      label:
        total > subtotal
          ? total > subtotal + charge
            ? "Piso do serviço"
            : "Fila ocupada"
          : "Desconto por disponibilidade",
      cents: total - subtotal,
    });
  return {
    minutes,
    level,
    rush: rush > 0,
    items,
    total,
    deposit: Math.ceil(total / 2),
    version: cfg.version,
    load: Math.round(load * 100),
  };
}
export function simulate(
  inputs: Scenario[],
  busy: Load,
  now: Clock,
  cfg: Settings,
): Line[] {
  const cal = calendar(cfg);
  const days: string[] = [];
  let day =
    now.hour < cfg.cutoff && isBusinessDay(now.today, cal)
      ? now.today
      : addBusinessDays(now.today, 1, cal);
  const last = inputs.reduce(
    (a, b) => (a > b.request.desired ? a : b.request.desired),
    now.today,
  );
  for (let n = 0; n < 385; n++) {
    days.push(day);
    if (day > last && n > 135) break;
    day = addBusinessDays(day, 1, cal);
  }
  const used = { ...busy };
  const lines: Line[] = [];
  // Primeiro os compromissos existentes. A urgência organiza apenas o lote em edição.
  const sorted = inputs
    .map((s, i) => ({ ...s, i }))
    .sort(
      (a, b) =>
        a.request.desired.localeCompare(b.request.desired) ||
        a.request.due.localeCompare(b.request.due) ||
        a.i - b.i,
    );
  for (const s of sorted) {
    const d = s.request;
    const internal = addBusinessDays(d.due, -cfg.slack, cal);
    const deadlineCheck = d.notice
      ? computeDeadline({
          noticeDate: d.notice,
          actType: d.act,
          days: d.days,
          slackBusinessDays: 0,
          ...cal,
        }).dueDate
      : "";
    const available = days.filter((x) => x <= d.desired);
    const slots: Reservation[] = [];
    let left = effort(d, cfg).minutes;
    for (const date of days) {
      const take = Math.min(left, cfg.minutes - (used[date] || 0));
      if (take > 0) {
        slots.push({ day: date, minutes: take });
        left -= take;
      }
      if (!left) break;
    }
    const earliest = left ? "" : slots.at(-1)?.day || "";
    const alternative = earliest && earliest <= internal ? earliest : "";
    let issue = "";
    if (d.source === "unknown" || (d.source === "own" && s.fee === null))
      issue = "André precisa conferir a origem ou o contrato.";
    else if (deadlineCheck && deadlineCheck !== d.due)
      issue =
        "O prazo calculado é " +
        pretty(deadlineCheck) +
        ". Confira o vencimento informado.";
    else if (!isBusinessDay(d.due, cal))
      issue =
        "O prazo processual está fora do calendário útil. Confira a data.";
    else if (d.desired < now.today) issue = "A data de recebimento já passou.";
    else if (d.desired > days.at(-1)!)
      issue = "Escolha uma data no próximo ano útil.";
    else if (d.desired > internal)
      issue = "O recebimento ultrapassa a folga do processo.";
    else if (!isBusinessDay(d.desired, cal))
      issue = "A entrega cai em dia sem expediente.";
    else if (d.desired === now.today && now.hour >= cfg.cutoff)
      issue = "O horário de corte para hoje já passou.";
    else if (!earliest || earliest > d.desired)
      issue = "Sem capacidade até a data solicitada.";
    const start = days[0] === now.today ? 0 : 1;
    const distance =
      d.desired === now.today
        ? 0
        : Math.max(start, available.length - 1 + start);
    const load =
      available.reduce((n, x) => n + (used[x] || 0), 0) /
      (Math.max(1, available.length) * cfg.minutes);
    // Distribuição a partir de hoje garante que o prazo oferecido caiba sem deslocar pedidos aceitos.
    const selected = issue ? [] : slots;
    for (const slot of selected)
      used[slot.day] = (used[slot.day] || 0) + slot.minutes;
    lines[s.i] = {
      ...price(s, cfg, distance, load),
      day: issue ? "" : d.desired,
      earliest,
      alternative,
      internal,
      deadlineCheck,
      slots: selected,
      businessDays: slots.length,
      issue,
    };
  }
  return lines;
}
export function totals(lines: Line[]) {
  return {
    total: lines.reduce((sum, row) => sum + row.total, 0),
    latest: lines.some((row) => row.issue)
      ? ""
      : lines
          .map((row) => row.day)
          .sort()
          .at(-1) || "",
  };
}
