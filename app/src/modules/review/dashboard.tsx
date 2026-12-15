import Link from "next/link";
import {
  ArrowUpRight,
  Plus,
  CalendarDays,
  ChevronRight,
  Clock3,
  CheckCheck,
  FileText,
  ArrowRight,
} from "lucide-react";
import { calculationLabels } from "@/modules/checklist/v1";
import { formatMoney } from "@/lib/utils";
import { orderStateLabels } from "@/modules/orders/state-machine";
import { deadlineBadge } from "@/modules/queue/queue";

import { active, paid, people, type Entry } from "./workflow";
import {
  clock,
  duration,
  pretty,
  services,
  calendar,
  type Settings,
} from "./planner";
import { addBusinessDays, isBusinessDay } from "@/modules/deadlines/calendar";
import { hostedValidationEnabled } from "@/modules/validation/environment";
import { readBook, reviewSession } from "./repository";
import { Simulator } from "./simulator";
import { existingLoad } from "./workflow";

export function dateTime(time: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(time));
}
export function Today({ panel = false }: { panel?: boolean }) {
  const today = clock().today;
  const full = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(today + "T12:00Z"));
  return (
    <div className="rv-heading">
      <div>
        <span className="eyebrow">
          <CalendarDays size={16} /> Hoje ·{" "}
          {panel ? "Painel do André" : "Área do advogado"}
        </span>
        <h1>
          <time dateTime={today}>{full}</time>
        </h1>
      </div>
      {panel ? (
        <Link href="/painel/fila" className="button">
          Fila de trabalho <ArrowUpRight size={17} />
        </Link>
      ) : (
        <Link className="button" href="/app/novo-pedido">
          <Plus size={18} /> Novo pedido
        </Link>
      )}
    </div>
  );
}
function Previous({ panel = false }: { panel?: boolean }) {
  if (!hostedValidationEnabled(process.env)) return null;
  const links = panel
    ? [
        ["/painel", "Painel"],
        ["/painel/pedidos", "Pedidos"],
        ["/painel/fila", "Fila"],
        ["/painel/clientes", "Clientes"],
        ["/painel/acessos", "Acessos"],
        ["/painel/configuracoes", "Configurações"],
      ]
    : [
        ["/app", "Processos e rascunhos"],
        ["/app/novo-pedido", "Checklist completo"],
        ["/app/conta", "Minha conta"],
      ];
  return (
    <details className="rv-box">
      <summary>Consultar a demonstração anterior</summary>
      <div className="rv-inline">
        {links.map(([path, label]) => (
          <Link className="rv-link" href={path + "?anterior=1"} key={path}>
            {label}
          </Link>
        ))}
      </div>
    </details>
  );
}
export function title(row: Entry) {
  return row.request.wages.map((w) => services[w]).join(" + ");
}
export function folder(row: Entry, panel = false) {
  return (panel ? "/painel" : "/app") + "/processos/" + row.id;
}
function todo(row: Entry) {
  const state = row.facts.state;
  if (state === "quoted") return "Conferir proposta";
  if (["awaiting_documents", "awaiting_payment"].includes(state)) {
    if (!row.files.document) return "Enviar documentos";
    if (!paid(row) && !row.files.receipt)
      return row.confirmed ? "Completar sinal" : "Anexar comprovante";
  }
  if (state === "awaiting_client" && row.awaitingReply)
    return "Responder ao André";
  return "";
}
export function statusLabel(row: Entry) {
  if (row.facts.state === "awaiting_payment" && row.files.receipt)
    return "Pix em conferência";
  if (row.facts.state === "awaiting_client" && !todo(row))
    return "Resposta enviada";
  if (row.facts.state === "awaiting_triage")
    return "Aguardando análise do André";
  return orderStateLabels[row.facts.state];
}
export function Dates({ row, panel = false }: { row: Entry; panel?: boolean }) {
  return (
    <div className="rv-dates">
      <span>
        <small>Prazo processual</small>
        {pretty(row.request.due)}
      </span>
      <span className="rv-red">
        <small>Entrega desejada</small>
        {pretty(row.request.desired)}
      </span>
      <span className="rv-green">
        <small>Entrega prevista</small>
        {pretty(row.line.day)}
      </span>
      {panel && (
        <span className="rv-red">
          <small>Prazo interno</small>
          {pretty(row.line.internal)}
        </span>
      )}
    </div>
  );
}
function WorkSection({ headline, rows }: { headline: string; rows: Entry[] }) {
  return (
    <section className="rv-box">
      <div className="rv-title">
        <h2>{headline}</h2>
        <span className="rv-count">{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="rv-empty">Nenhum pedido nesta etapa.</p>
      ) : (
        rows.map((o) => (
          <Link className="rv-task" href={folder(o)} key={o.id}>
            <div>
              <strong>{o.request.number}</strong>
              <p>
                {title(o)} · {duration(o.line.minutes)} de cálculo
              </p>
              <span className={todo(o) ? "rv-link" : "rv-tag"}>
                {todo(o) || statusLabel(o)}{" "}
                {todo(o) && <ArrowRight size={14} />}
              </span>
            </div>
            <Dates row={o} />
            <ChevronRight size={18} />
          </Link>
        ))
      )}
    </section>
  );
}
export async function LawyerDashboard({ batch }: { batch?: string }) {
  const session = await reviewSession(["client"]);
  const user = session.person;
  const all = await readBook(session, (b) =>
    b.orders.filter((o) => o.owner === user.id),
  );
  const delivered = all.filter((o) => o.delivered);
  const pending = all.filter((o) => !o.delivered && todo(o));
  const work = all.filter((o) => !o.delivered && !todo(o));
  return (
    <div className="rv">
      <Today />
      {batch && /^\d+$/.test(batch) && (
        <p role="status" className="rv-success">
          Lote registrado. Confira cada pedido abaixo.
        </p>
      )}
      <div className="rv-stats">
        {[
          { icon: Clock3, label: "Aguardando você", count: pending.length },
          { icon: FileText, label: "Em andamento", count: work.length },
          { icon: CheckCheck, label: "Entregues", count: delivered.length },
        ].map(({ icon: Glyph, label, count }) => {
          return (
            <div key={String(label)}>
              <Glyph size={20} />
              <span>{String(label)}</span>
              <strong>{Number(count)}</strong>
            </div>
          );
        })}
      </div>
      <WorkSection headline="Aguardando você" rows={pending} />
      <WorkSection headline="Em andamento" rows={work} />
      <section className="rv-archive">
        <h2>Entregues</h2>
        {!delivered.length && <p>Nenhuma entrega anterior.</p>}
        {delivered.map((o) => (
          <Link key={o.id} href={folder(o)}>
            <span>
              {o.request.number} · {title(o)}
            </span>
            <span>Entregue {pretty(o.delivered)}</span>
            <span>Prazo {pretty(o.request.due)}</span>
            <ChevronRight size={16} />
          </Link>
        ))}
      </section>
      <Previous />
    </div>
  );
}
export async function NewSimulation({ parent }: { parent?: string }) {
  const session = await reviewSession(["client"]);
  const user = session.person;
  const now = clock();
  const data = await readBook(session, (b) => ({
    prior: b.orders
      .filter((o) => o.delivered && o.owner === user.id)
      .map((o) => ({
        id: o.id,
        number: o.request.number,
        fee: o.originalFee,
        delivered: o.delivered,
      })),
    settings: b.settings,
    load: existingLoad(b.orders, now, b.settings),
    end: b.clients[user.id].end,
    next: b.orders.length + 1,
  }));
  return <Simulator {...data} now={now} parent={parent} />;
}
export function originLabel(row: Entry) {
  return {
    new: "Novo",
    external: "Novo · cálculo externo",
    own: "Retorno",
    unknown: "A conferir",
  }[row.request.source];
}
export function forecast(queue: Entry[], settings: Settings) {
  const now = clock(),
    cal = calendar(settings);
  let day =
    now.hour < settings.cutoff && isBusinessDay(now.today, cal)
      ? now.today
      : addBusinessDays(now.today, 1, cal);
  let space = settings.minutes;
  const result = new Map<string, string>();
  for (const row of queue.toSorted((a, b) =>
    a.line.day.localeCompare(b.line.day),
  )) {
    let minutes = row.line.minutes;
    while (minutes > space) {
      minutes -= space;
      day = addBusinessDays(day, 1, cal);
      space = settings.minutes;
    }
    space -= minutes;
    result.set(row.id, day);
  }
  return result;
}
export async function Board({
  queueOnly = false,
  filters,
}: {
  queueOnly?: boolean;
  filters: Record<string, string | undefined>;
}) {
  const session = await reviewSession(["calculator"]);
  const { orders, settings } = await readBook(session, (b) => b);
  const queue = orders
    .filter(active)
    .sort((a, b) => a.line.internal.localeCompare(b.line.internal));
  const today = clock().today;
  const projected = forecast(queue, settings);
  const proposals = orders.filter((o) => o.facts.state === "quoted");
  const waiting = orders.filter((o) =>
    ["awaiting_payment", "awaiting_triage", "awaiting_documents"].includes(
      o.facts.state,
    ),
  );
  const href = (key: string, value: string) => {
    const query = new URLSearchParams();
    for (const k of ["verba", "origem", "situacao"])
      if (filters[k]) query.set(k, filters[k]!);
    if (value) query.set(key, value);
    else query.delete(key);
    return (queueOnly ? "/painel/fila" : "/painel") + "?" + query;
  };
  function tabs(key: string, buttons: Record<string, string>) {
    return (
      <div className="rv-filters">
        {Object.entries(buttons).map(([k, v]) => (
          <Link
            key={k}
            href={href(key, k)}
            aria-current={(filters[key] || "") === k ? "true" : undefined}
            scroll={false}
          >
            {v}
          </Link>
        ))}
      </div>
    );
  }
  function section(challenge: boolean) {
    const rows = queue.filter(
      (o) =>
        (o.request.type === "challenge") === challenge &&
        (!filters.situacao || o.facts.state === filters.situacao) &&
        (challenge
          ? !filters.origem ||
            (filters.origem === "own") === (o.request.source === "own")
          : !filters.verba || o.request.wages.some((w) => w === filters.verba)),
    );
    return (
      <section className="rv-box">
        <div className="rv-title">
          <h2>{challenge ? "Impugnação" : "Iniciais / Execução"}</h2>
          <span className="rv-count">{rows.length}</span>
        </div>
        {challenge
          ? tabs("origem", { "": "Todos", own: "Retorno", new: "Novo" })
          : tabs("verba", {
              "": "Todos",
              overtime: "HE",
              severance: "Rescisão",
              unhealthy: "Insalubridade",
            })}
        {!rows.length && (
          <p className="rv-empty">Nenhum trabalho nesta seleção.</p>
        )}
        {rows.map((o) => {
          const badge = deadlineBadge(o.line.internal, today);
          const risk = projected.get(o.id)! > o.line.day;
          return (
            <Link key={o.id} className="rv-work" href={folder(o, true)}>
              <div>
                <span className="rv-id">
                  {o.id} · {o.name}
                </span>
                <strong>{title(o)}</strong>
                <small>{o.request.number}</small>
                <small>
                  {calculationLabels[o.request.type]} · {originLabel(o)} ·{" "}
                  {statusLabel(o)}
                </small>
                <p>
                  Processual {pretty(o.request.due)} · Solicitada{" "}
                  {pretty(o.request.desired)}
                </p>
                <p>
                  {challenge ? "Prazo de entrega" : "Entrega"}{" "}
                  {pretty(o.line.day)} · {duration(o.line.minutes)}
                </p>
                {risk ? (
                  <span className="rv-red">
                    Risco de atraso · previsão atual{" "}
                    {pretty(projected.get(o.id)!)}
                  </span>
                ) : (
                  <small>
                    Conclusão estimada na fila · {pretty(projected.get(o.id)!)}
                  </small>
                )}
              </div>
              <div className="rv-due">
                <small>{challenge ? "Prazo interno" : "Prazo empresa"}</small>
                <strong>{pretty(o.line.internal)}</strong>
                <small>{badge.label}</small>
              </div>
            </Link>
          );
        })}
      </section>
    );
  }
  function side(rows: Entry[], heading: string, proposal = false) {
    return (
      <section className="rv-box">
        <div className="rv-title">
          <h3>{heading}</h3>
          <span className="rv-count">{rows.length}</span>
        </div>
        {!rows.length && <p className="rv-empty">Tudo em dia.</p>}
        {rows.map((o) => {
          const age = Math.floor(
            (Date.now() -
              Date.parse(
                o.previous?.length ? o.history.at(-1)!.time : o.created,
              )) /
              86400000,
          );
          return (
            <Link key={o.id} href={folder(o, true)} className="rv-compact">
              <span>
                {o.name} · {o.id}
              </span>
              <small>
                {proposal
                  ? age === 0
                    ? "Enviada hoje"
                    : "Enviada há " + age + (age === 1 ? " dia" : " dias")
                  : statusLabel(o)}
              </small>
              {o.files.receipt && !paid(o) && <b>Conferir Pix</b>}
            </Link>
          );
        })}
      </section>
    );
  }
  return (
    <div className="rv">
      <Today panel />
      {!queueOnly && <Previous panel />}
      <div className="rv-board">
        <div className="rv-stack">
          <div className="rv-title">
            <h2>{queueOnly ? "Fila de trabalho" : "Quadro de trabalhos"}</h2>
            <span>{queue.length} em execução</span>
          </div>
          {queueOnly &&
            tabs("situacao", {
              "": "Todos",
              queued: "Na fila",
              in_analysis: "Em análise",
              awaiting_client: "Aguardando cliente",
              in_calculation: "Em cálculo",
              in_review: "Revisão",
              in_adjustment: "Ajustes",
            })}
          {section(false)}
          {section(true)}
        </div>
        <aside className="rv-stack">
          {side(waiting, "Conferência")}
          {side(proposals, "Propostas abertas", true)}
          <Link href="/painel/pedidos" className="rv-link">
            Consultar todos os pedidos <ArrowRight size={15} />
          </Link>
        </aside>
      </div>
    </div>
  );
}
export async function OrdersList() {
  const session = await reviewSession(["calculator"]);
  const { orders } = await readBook(session, (b) => b);
  return (
    <div className="rv">
      <h1>Pedidos</h1>
      <section className="rv-box">
        {orders.map((o) => (
          <Link key={o.id} className="rv-list" href={folder(o, true)}>
            <span>
              {o.id} · {o.name}
              <small>{paid(o) ? o.request.number : "Em conferência"}</small>
            </span>
            <span>{statusLabel(o)}</span>
            <strong>{formatMoney(o.line.total)}</strong>
            <ChevronRight size={16} />
          </Link>
        ))}
      </section>
    </div>
  );
}
export async function AccountInfo() {
  const session = await reviewSession(["client"]);
  const user = session.person;
  const client = await readBook(session, (b) => b.clients[user.id]);
  const userInfo = Object.values(people).find((p) => p.id === user.id)!;
  return (
    <div className="rv">
      <h1>Minha conta</h1>
      <section className="rv-box">
        <h2>{userInfo.name}</h2>
        <p>
          Perfil de demonstração.{" "}
          {client.end
            ? "Pagamento ao final por contrato."
            : "Pagamento por Pix com entrada de 50%."}
        </p>
        <p>
          Retornos dos novos pedidos ·{" "}
          {client.fee === null ? "Sob análise" : formatMoney(client.fee)}
        </p>
      </section>
    </div>
  );
}
