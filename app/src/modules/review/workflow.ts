import {
  transition,
  type Order,
  type OrderEvent,
  orderStateLabels,
} from "@/modules/orders/state-machine";
import { addBusinessDays, isBusinessDay } from "@/modules/deadlines/calendar";
import {
  calendar,
  defaults,
  example,
  simulate,
  type RequestData,
  type Line,
  type Load,
  type Clock,
  type Settings,
} from "./planner";
import type { LaunchStatus } from "@/modules/launch-plan/types";
export const people = {
  lawyer: { id: "marina", role: "client", name: "Marina Duarte" },
  calculator: { id: "andre", role: "calculator", name: "André Costa" },
  second: { id: "sofia", role: "client", name: "Sofia Ribeiro" },
} as const;
export type Person = (typeof people)[keyof typeof people];
export const fileLabels = {
  document: "Processo",
  prior: "Cálculo anterior",
  receipt: "Comprovante Pix",
  calculation: "Cálculo",
  opinion: "Parecer assinado",
  pjc: "Arquivo PJe-Calc",
};
export type Kind = keyof typeof fileLabels;
export type Entry = {
  id: string;
  owner: string;
  name: string;
  request: RequestData;
  line: Line;
  facts: Order;
  created: string;
  history: { time: string; label: string }[];
  confirmed: number;
  delivered: string;
  fee: number | null;
  exempt: boolean;
  files: Partial<Record<Kind, string>>;
  revision: number;
  originalFee: number | null;
  awaitingReply?: boolean;
  checkedNotice?: string;
  previous?: { line: Line; reason: string }[];
};
export type Book = {
  settings: Settings;
  orders: Entry[];
  planning: Record<string, { status: LaunchStatus; revision: number }>;
  audit: { at: string; name: string; id: string; kind: Kind; mode: string }[];
  clients: Record<string, { end: boolean; fee: number | null }>;
};
export function active(row: Entry) {
  return [
    "queued",
    "in_analysis",
    "in_calculation",
    "in_review",
    "awaiting_client",
    "in_adjustment",
  ].includes(row.facts.state);
}
export function belongs(row: Entry, actor: Person) {
  return actor.role === "calculator" || row.owner === actor.id;
}
export function paid(row: Entry) {
  return (
    row.facts.quoteAccepted &&
    (row.exempt ||
      (row.confirmed >= row.line.deposit && row.facts.depositConfirmed))
  );
}
export function canRead(row: Entry, kind: Kind, actor: Person) {
  if (!belongs(row, actor) || !row.files[kind]) return false;
  if (kind === "receipt") return true;
  if (kind === "document" || kind === "prior")
    return actor.role === "client" || paid(row);
  return (
    paid(row) &&
    row.facts.calculatorReviewed &&
    row.facts.deliveryComplete &&
    !!row.delivered
  );
}
export function existingLoad(
  orders: Entry[],
  now: Clock,
  settings: Settings,
  skip?: string,
) {
  const used: Load = {};
  for (const order of orders) {
    if (
      order.id === skip ||
      (!active(order) &&
        !["awaiting_payment", "awaiting_documents"].includes(order.facts.state))
    )
      continue;
    for (const slot of order.line.slots) {
      let when = slot.day < now.today ? now.today : slot.day;
      if (!isBusinessDay(when, calendar(settings)))
        when = addBusinessDays(when, 1, calendar(settings));
      used[when] = (used[when] || 0) + slot.minutes;
    }
  }
  // Trabalho pendente não desaparece quando o dia termina.
  const cal = calendar(settings);
  for (
    let i = 0, day = now.today;
    i < 385;
    i++, day = addBusinessDays(day, 1, cal)
  ) {
    const capacity =
      i === 0 && (now.hour >= settings.cutoff || !isBusinessDay(day, cal))
        ? 0
        : settings.minutes;
    if ((used[day] || 0) > capacity) {
      const next = addBusinessDays(day, 1, cal);
      used[next] = (used[next] || 0) + used[day] - capacity;
      used[day] = capacity;
    }
    if (!Object.keys(used).some((key) => key > day)) break;
  }
  return used;
}
export class ReviewError extends Error {}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new ReviewError(message);
}
export function origin(book: Book, actor: Person, d: RequestData) {
  if (d.source !== "own") return null;
  const parent = book.orders.find(
    (o) =>
      o.id === d.parent &&
      o.owner === actor.id &&
      o.request.number === d.number &&
      o.delivered,
  );
  check(
    parent,
    "O pedido anterior deve ser uma entrega sua no mesmo processo.",
  );
  return parent.originalFee;
}
export function makeEntry(
  id: string,
  person: Person,
  request: RequestData,
  line: Line,
  fee: number | null,
  agreement: Book["clients"][string],
  created: string,
): Entry {
  const review = !!line.issue;
  const exempt = agreement.end || line.total === 0;
  return {
    id,
    owner: person.id,
    name: person.name,
    request,
    line,
    created,
    fee,
    originalFee: agreement.fee,
    exempt,
    revision: 1,
    confirmed: 0,
    delivered: "",
    files: {},
    facts: {
      state: review ? "awaiting_triage" : "quoted",
      clientOwnerId: person.id,
      quoteAccepted: false,
      depositConfirmed: false,
      hasContract: exempt,
      minimumDocumentPresent: false,
      calculatorReviewed: false,
      deliveryComplete: false,
      balanceConfirmed: false,
    },
    history: [
      {
        time: created,
        label: review ? "Encaminhado para conferência" : "Proposta emitida",
      },
    ],
  };
}
export const actionNames = [
  "accept",
  "receipt",
  "document",
  "confirm",
  "start_analysis",
  "start_calculation",
  "submit_review",
  "deliver",
  "resolve",
  "revise",
  "answer",
  "request_information",
  "receive_information",
] as const;
export type Operation = (typeof actionNames)[number];
export function advance(
  order: Entry,
  actor: Person,
  action: Operation,
  opts: {
    at: string;
    day: string;
    file?: string;
    amount?: number;
    reviewed?: boolean;
    deliverables?: Entry["files"];
    note?: string;
  },
) {
  check(belongs(order, actor), "Pedido indisponível.");
  const state = order.facts.state;
  const move = (event: OrderEvent) => {
    order.facts = transition(order.facts, event, actor);
  };
  let label = "";
  if (action === "accept") {
    check(
      actor.role === "client" && !order.line.issue,
      "Proposta indisponível.",
    );
    move("accept_quote");
    label = "Proposta aceita · condições preservadas";
  } else if (action === "document" || action === "receipt") {
    check(
      actor.role === "client" &&
        ["awaiting_payment", "awaiting_documents"].includes(state) &&
        opts.file,
      "Envio indisponível.",
    );
    if (action === "receipt") {
      check(
        !order.exempt && !order.files.receipt,
        "O comprovante já foi enviado ou o sinal é dispensado.",
      );
      order.files.receipt = opts.file;
      label = "Comprovante enviado para conferência";
    } else {
      check(!order.files.document, "O processo já foi anexado.");
      order.files.document = opts.file;
      order.facts.minimumDocumentPresent = true;
      label = "Documento do processo recebido";
    }
  } else if (action === "confirm") {
    check(
      actor.role === "calculator" &&
        order.files.receipt &&
        state === "awaiting_payment" &&
        !order.facts.depositConfirmed &&
        !order.exempt,
      "Confira o comprovante antes da baixa.",
    );
    const amount = opts.amount || 0;
    check(
      Number.isSafeInteger(amount) &&
        amount > order.confirmed &&
        amount <= order.line.deposit,
      "Informe o total recebido até o valor do sinal.",
    );
    order.confirmed = amount;
    order.facts.depositConfirmed = amount === order.line.deposit;
    if (!order.facts.depositConfirmed) {
      delete order.files.receipt;
      label = "Sinal parcial · envie o comprovante do complemento";
    } else {
      label = "Sinal de 50% confirmado";
      order.facts.state = "awaiting_documents";
    }
  } else if (action === "answer") {
    check(
      actor.role === "client" &&
        state === "awaiting_client" &&
        order.awaitingReply &&
        opts.note,
      "Informe o esclarecimento solicitado.",
    );
    order.awaitingReply = false;
    label = "Resposta do advogado · " + opts.note;
  } else if (action === "deliver") {
    check(
      actor.role === "calculator" &&
        opts.reviewed &&
        opts.deliverables?.calculation &&
        opts.deliverables?.opinion &&
        opts.deliverables?.pjc &&
        paid(order) &&
        state === "in_review",
      "Confirme a revisão e os três arquivos da entrega.",
    );
    order.files = { ...order.files, ...opts.deliverables };
    order.facts.calculatorReviewed = true;
    order.facts.deliveryComplete = true;
    move("deliver");
    order.delivered = opts.day;
    label = "Revisão e assinatura confirmadas · entrega liberada";
  } else {
    check(
      action !== "resolve" && action !== "revise",
      "Confira a alteração solicitada.",
    );
    if (action === "request_information") {
      check(opts.note, "Escreva a mensagem.");
      order.awaitingReply = true;
    }
    if (action === "receive_information")
      check(
        actor.role === "calculator" && order.awaitingReply === false,
        "Aguarde a resposta do advogado.",
      );
    move(action);
    label =
      orderStateLabels[order.facts.state] +
      (opts.note ? " · " + opts.note : "");
  }
  order.history.push({ time: opts.at, label });
  if (
    ["awaiting_payment", "awaiting_documents"].includes(order.facts.state) &&
    paid(order) &&
    order.facts.minimumDocumentPresent
  ) {
    order.facts = transition(order.facts, "queue", {
      id: "automatic",
      role: "system",
    });
    order.history.push({ time: opts.at, label: "Entrada na fila do André" });
  }
  order.revision++;
}
export function seed(clock: Clock, at: string): Book {
  const book: Book = {
    settings: structuredClone(defaults),
    orders: [],
    clients: {
      marina: { end: false, fee: 0 },
      sofia: { end: true, fee: 18000 },
    },
    planning: {},
    audit: [],
  };
  const shift = (n: number) => addBusinessDays(clock.today, n);
  function sample(
    n: number,
    owner: Person,
    state: Order["state"],
    offset: number,
    wage: RequestData["wages"][number],
    type: RequestData["type"],
    parent?: Entry,
  ) {
    const d = example(n, clock.today, defaults);
    d.type = type;
    d.wages = [wage];
    d.desired = shift(offset);
    d.due = shift(offset + 2);
    if (parent) {
      d.parent = parent.id;
      d.number = parent.request.number;
      d.source = "own";
    }
    if (type === "challenge" && !parent) d.source = "external";
    const fee = parent?.originalFee ?? null;
    const line = simulate(
      [{ request: d, fee }],
      {},
      {
        today: state === "quoted" ? clock.today : shift(offset - 4),
        hour: state === "quoted" ? clock.hour : 9,
      },
      defaults,
    )[0];
    const created =
      offset < 0
        ? shift(offset - 4) + "T14:00:00.000Z"
        : new Date(
            Date.parse(at) - Math.max(1, 4 - offset) * 86400000,
          ).toISOString();
    const row = makeEntry(
      "MAR-" + String(n).padStart(3, "0"),
      owner,
      d,
      line,
      fee,
      book.clients[owner.id],
      created,
    );
    const accepted = state !== "quoted",
      done = state === "delivered",
      ready = accepted && state !== "awaiting_payment";
    row.facts = {
      ...row.facts,
      state,
      quoteAccepted: accepted,
      depositConfirmed: ready && !row.exempt,
      minimumDocumentPresent: accepted,
      deliveryComplete: done,
      calculatorReviewed: done,
    };
    if (d.source !== "new") row.files.prior = "example";
    if (accepted) {
      row.files.document = "example";
      row.history.push({ label: "Proposta aceita", time: created });
      if (!row.exempt) row.files.receipt = "example";
    }
    if (ready) {
      row.confirmed = row.exempt ? 0 : line.deposit;
      row.history.push({
        label: row.exempt ? "Contrato confirmado" : "Sinal confirmado",
        time: created,
      });
    }
    if (done) {
      row.delivered = shift(offset - 1);
      row.files = {
        ...row.files,
        calculation: "example",
        pjc: "example",
        opinion: "example",
      };
    } else if (accepted)
      row.line.slots = [
        {
          day: offset < 0 ? clock.today : shift(offset),
          minutes: line.minutes,
        },
      ];
    if (accepted)
      row.history.push({
        label: orderStateLabels[state],
        time: done ? row.delivered + "T15:00:00Z" : at,
      });
    book.orders.unshift(row);
    return row;
  }
  const original = sample(
    1,
    people.lawyer,
    "delivered",
    -3,
    "overtime",
    "liquidation",
  );
  const other = sample(
    2,
    people.lawyer,
    "delivered",
    -5,
    "unhealthy",
    "initial",
  );
  other.originalFee = 18000;
  sample(3, people.second, "in_analysis", -1, "severance", "initial");
  sample(4, people.lawyer, "in_calculation", 1, "overtime", "liquidation");
  sample(5, people.lawyer, "queued", 2, "unhealthy", "challenge", original);
  sample(6, people.second, "queued", 3, "severance", "challenge");
  sample(7, people.lawyer, "awaiting_payment", 4, "severance", "liquidation");
  sample(8, people.lawyer, "quoted", 3, "unhealthy", "initial");
  sample(9, people.lawyer, "quoted", 4, "overtime", "challenge");
  const missing = sample(
    10,
    people.lawyer,
    "awaiting_documents",
    5,
    "severance",
    "initial",
  );
  missing.facts.depositConfirmed = true;
  missing.confirmed = missing.line.deposit;
  missing.facts.minimumDocumentPresent = false;
  delete missing.files.document;

  return book;
}
