import { describe, it, expect } from "vitest";
import { addBusinessDays } from "@/modules/deadlines/calendar";
import {
  defaults,
  example,
  requestSchema,
  simulate,
  totals,
  effort,
  clock,
  settingsSchema,
  type RequestData,
  type Scenario,
} from "./planner";
import {
  advance,
  origin,
  canRead,
  existingLoad,
  people,
  seed,
  makeEntry,
  active,
} from "./workflow";
import { trainingSteps } from "@/modules/training/content";
import { reviewLesson } from "./training";
const today = "2026-12-15";
const now = { today, hour: 9 };
const opts = { at: today + "T15:00:00Z", day: today };
const { calculator, lawyer, second } = people;
function input(
  patch: Partial<RequestData> = {},
  fee: number | null = null,
): Scenario {
  return { request: { ...example(22, today, defaults), ...patch }, fee };
}
const quote = (d: Partial<RequestData> = {}, fee: number | null = null) =>
  simulate([input(d, fee)], {}, now, defaults)[0];
const fresh = (end = false) =>
  makeEntry(
    "demo",
    lawyer,
    input().request,
    quote(),
    null,
    { end, fee: 0 },
    opts.at,
  );
describe("Proposta e capacidade", () => {
  it("valida a origem e o vínculo com a entrega original", () => {
    const book = seed(now, opts.at);
    const own = book.orders.find((o) => o.id === "MAR-001")!;
    const d = input({
      number: own.request.number,
      source: "own",
      parent: own.id,
    }).request;
    expect(requestSchema.parse(d)).toEqual(d);
    expect(origin(book, lawyer, d)).toBe(0);
    expect(() => origin(book, second, d)).toThrow();
    expect(() =>
      origin(book, lawyer, {
        ...d,
        number: example(4, today, defaults).number,
      }),
    ).toThrow();
    expect(requestSchema.safeParse({ ...d, parent: "" }).success).toBe(false);
    expect(requestSchema.safeParse({ ...d, doc: "handwritten" }).success).toBe(
      false,
    );
    expect(own.delivered).toBeTruthy();
  });
  it("distingue o custo de retorno próprio, conferência e primeira atuação externa", () => {
    expect(quote({ source: "own" }, 0).total).toBe(0);
    expect(quote({ source: "own" }, 18000).deposit).toBe(9000);
    expect(quote({ source: "external" }, 0).total).toBeGreaterThan(0);
    expect(quote({ source: "unknown" }).day).toBe("");
    expect(quote({ source: "own" }).issue).toContain("contrato");
  });
  it("mantém o piso e separa tempo, urgência por serviço e documentos", () => {
    const normal = quote({ desired: addBusinessDays(today, 4) });
    const fast = quote({ desired: today });
    expect(normal.total).toBe(defaults.floor);
    expect(fast.total).toBeGreaterThan(normal.total);
    expect(quote({ wages: ["severance"], desired: today }).total).toBeLessThan(
      fast.total,
    );
    const manual = quote({
      doc: "handwritten",
      months: 4,
      wages: ["overtime", "unhealthy"],
    });
    expect(manual.total).toBeGreaterThan(normal.total);
    expect(manual.minutes).toBeGreaterThan(fast.minutes);
    expect(manual.items.reduce((sum, item) => sum + item.cents, 0)).toBe(
      manual.total,
    );
    expect(
      effort(input({ wages: ["severance", "overtime"] }).request, defaults)
        .minutes,
    ).toBe(240);
  });
  it("confere capacidade, calendário, corte e divergência da intimação", () => {
    const urgent = input({ desired: today });
    const busy = simulate([urgent], { [today]: 600 }, now, defaults)[0];
    expect(busy.day).toBe("");
    expect(busy.alternative).toBe("2026-12-16");
    expect(
      simulate([urgent], {}, { ...now, hour: 18 }, defaults)[0].issue,
    ).toContain("corte");
    expect(
      simulate([urgent], {}, now, { ...defaults, suspension: today })[0].issue,
    ).toContain("expediente");
    expect(quote({ desired: "2026-12-21" }).issue).toContain("expediente");
    expect(quote({ due: "2026-12-16" }).issue).toContain("folga");
    expect(quote({ notice: today, days: 5 }).deadlineCheck).toBe("2027-01-22");
    expect(quote({ notice: today, days: 5 }).issue).toContain("vencimento");
    expect(clock(new Date("2026-12-16T01:00Z"))).toEqual({ today, hour: 22 });
  });
  it("recalcula o lote, prioriza o urgente e preserva as reservas", () => {
    const busy = { [today]: 270 };
    const a = input(),
      b = input({ desired: today, wages: ["overtime"] });
    const single = simulate([a], busy, now, defaults);
    const triple = simulate([a, a, b], busy, now, defaults);
    expect(triple[2].earliest).toBe(today);
    expect(single[0].earliest).toBe(today);
    expect(triple[0].earliest).toBe("2026-12-16");
    expect(busy[today]).toBe(270);
    const ten = simulate(
      Array.from({ length: 10 }, () => a),
      busy,
      now,
      defaults,
    );
    expect(ten).toHaveLength(10);
    expect(ten[9].total).toBeGreaterThan(single[0].total);
    expect(totals(ten).latest).toBe("2026-12-18");
    expect(
      totals(
        [120000, 135000, 90000].map((total, i) => ({ ...triple[i], total })),
      ).total,
    ).toBe(345000);
    expect(simulate([a], busy, now, defaults)).toEqual(single);
  });
  it("ordena as pendências em dias úteis sem alterar prazos aceitos", () => {
    const book = seed(now, opts.at);
    const copy = structuredClone(book);
    expect(settingsSchema.parse(defaults)).toEqual(defaults);
    const load = existingLoad(
      book.orders,
      { today: "2026-12-19", hour: 18 },
      defaults,
    );
    expect(load["2027-01-21"]).toBeGreaterThan(0);
    expect(book).toEqual(copy);
  });
});
describe("Acesso, sinal e entrega", () => {
  it("comprovante e pagamento parcial não liberam o pedido", () => {
    const e = fresh();
    advance(e, lawyer, "accept", opts);
    advance(e, lawyer, "document", { ...opts, file: "example" });
    advance(e, lawyer, "receipt", { ...opts, file: "example" });
    expect(canRead(e, "receipt", calculator)).toBe(true);
    expect(canRead(e, "document", calculator)).toBe(false);
    expect(() =>
      advance(e, lawyer, "confirm", { ...opts, amount: 1000 }),
    ).toThrow();
    advance(e, calculator, "confirm", { ...opts, amount: 1000 });
    expect(active(e)).toBe(false);
    expect(canRead(e, "document", calculator)).toBe(false);
    advance(e, lawyer, "receipt", { ...opts, file: "example" });
    advance(e, calculator, "confirm", { ...opts, amount: e.line.deposit });
    expect(active(e)).toBe(true);
    expect(canRead(e, "document", calculator)).toBe(true);
    expect(canRead(e, "document", second)).toBe(false);
    expect(canRead(e, "calculation", lawyer)).toBe(false);
  });
  it("contrato dispensa sinal, exige documento e revisão, isola outro cliente", () => {
    const e = fresh(true);
    expect(() => advance(e, second, "accept", opts)).toThrow();
    advance(e, lawyer, "accept", opts);
    expect(active(e)).toBe(false);
    advance(e, lawyer, "document", { ...opts, file: "sample" });
    expect(active(e)).toBe(true);
    advance(e, calculator, "start_analysis", opts);
    advance(e, calculator, "request_information", {
      ...opts,
      note: "Conferir dados.",
    });
    advance(e, lawyer, "answer", { ...opts, note: "Confirmado." });
    advance(e, calculator, "receive_information", opts);
    advance(e, calculator, "start_calculation", opts);
    advance(e, calculator, "submit_review", opts);
    const files = { calculation: "pdf", pjc: "pjc", opinion: "pdf" };
    expect(() =>
      advance(e, calculator, "deliver", { ...opts, deliverables: files }),
    ).toThrow();
    advance(e, calculator, "deliver", {
      ...opts,
      reviewed: true,
      deliverables: files,
    });
    expect(canRead(e, "pjc", lawyer)).toBe(true);
    expect(canRead(e, "pjc", second)).toBe(false);
    expect(active(e)).toBe(false);
  });
  it("não libera o trabalho com o sinal confirmado sem documento", () => {
    const e = fresh();
    advance(e, lawyer, "accept", opts);
    advance(e, lawyer, "receipt", { ...opts, file: "example" });
    advance(e, calculator, "confirm", { ...opts, amount: e.line.deposit });
    expect(e.facts.state).toBe("awaiting_documents");
    advance(e, lawyer, "document", { ...opts, file: "example" });
    expect(active(e)).toBe(true);
  });
  it("mantém os doze nós do guia ligados a instruções da revisão", () => {
    const lessons = trainingSteps.map(reviewLesson);
    expect(lessons).toHaveLength(12);
    expect(
      lessons.every((l) => l.actions.length === 3 && l.result && l.where),
    ).toBe(true);
  });
});
