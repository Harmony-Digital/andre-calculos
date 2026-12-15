"use client";
import { useState } from "react";
import {
  ArrowRight,
  Plus,
  Trash2,
  CalendarDays,
  PenLine,
  Timer,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { calculationLabels } from "@/modules/checklist/v1";
import { addBusinessDays } from "@/modules/deadlines/calendar";
import {
  calendar,
  changes,
  documents,
  duration,
  example,
  pretty,
  requestSchema,
  services,
  simulate,
  sources,
  totals,
  type Clock,
  type Load,
  type RequestData,
  type Settings,
} from "./planner";
import { Action, Upload } from "./forms";

type Previous = {
  id: string;
  number: string;
  fee: number | null;
  delivered: string;
};
type Props = {
  prior: Previous[];
  settings: Settings;
  now: Clock;
  load: Load;
  next: number;
  parent?: string;
  end: boolean;
};
function options(values: Record<string, string>) {
  return Object.entries(values).map(([k, v]) => (
    <option value={k} key={k}>
      {v}
    </option>
  ));
}
export function Simulator({
  prior,
  settings,
  now,
  load,
  next,
  parent,
  end,
}: Props) {
  const [rows, setRows] = useState<RequestData[]>(() => {
    const d = example(next, now.today, settings);
    const previous = prior.find((p) => p.id === parent);
    if (previous) {
      d.source = "own";
      d.number = previous.number;
      d.parent = previous.id;
      d.type = "update";
    }
    return [d];
  });
  const [selected, select] = useState(0);
  const [serial, setSerial] = useState(next + 1);
  const [review, ask] = useState(false);
  const d = rows[selected];
  const cfg = calendar(settings);
  const update = (values: Partial<RequestData>) => {
    ask(false);
    setRows(
      rows.map((row, i) => (selected === i ? { ...row, ...values } : row)),
    );
  };
  const numberField = (
    key: "claimants" | "casePages" | "months" | "pages" | "days",
    label: string,
    max: number,
    min = 0,
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={d[key] || ""}
        placeholder="0"
        onChange={(e) => update({ [key]: Number(e.target.value) })}
      />
    </label>
  );
  const scenario = (request: RequestData) => ({
    request,
    fee: prior.find((p) => p.id === request.parent)?.fee ?? null,
  });
  const errors = rows.map((row) => {
    const issue = requestSchema.safeParse(row).error?.issues[0];
    if (!issue) return undefined;
    if (issue.code === "custom") return issue.message;
    const messages: Record<string, string> = {
      claimants: "Use de 1 a 50 reclamantes.",
      casePages: "Informe de 1 a 10.000 páginas.",
      months: "Use até 120 meses.",
      pages: "Use até 3.000 páginas.",
      days: "Informe de 1 a 365 dias úteis.",
    };
    return messages[String(issue.path[0])] || "Confira os campos do processo.";
  });
  const duplicate =
    new Set(rows.map((row) => row.number.replace(/\D/g, ""))).size !==
    rows.length;
  const valid = !errors.some(Boolean) && !duplicate;
  const lines = valid ? simulate(rows.map(scenario), load, now, settings) : [];
  const current = lines[selected];
  const alternatives = current
    ? [now.today, addBusinessDays(now.today, 4, cfg)].map(
        (desired) =>
          simulate(
            rows.map((r, i) =>
              scenario(i === selected ? { ...r, desired } : r),
            ),
            load,
            now,
            settings,
          )[selected],
      )
    : [];
  const summary = totals(lines);
  const blocked = lines.some((l) => l.issue);
  const choose = (i: number) => {
    select(i);
    document.getElementById("rv-editor")?.scrollIntoView({ block: "start" });
  };
  function add() {
    const draft = example(serial, now.today, settings);
    draft.wages = [serial % 2 ? "severance" : "unhealthy"];
    setSerial(serial + 1);
    setRows([...rows, draft]);
    ask(false);
    choose(rows.length);
  }
  function remove(index: number) {
    setRows(rows.filter((_, i) => i !== index));
    select(index <= selected ? Math.max(0, selected - 1) : selected);
    ask(false);
  }
  return (
    <div className="rv">
      <header className="rv-heading">
        <div>
          <span className="eyebrow">Área do advogado · Novo pedido</span>
          <h1>Simular prazo e valor</h1>
          <p>
            Use apenas processos de demonstração. Os valores mudam conforme a
            agenda.
          </p>
        </div>
      </header>
      <div className="rv-two" id="rv-editor">
        <section className="rv-box">
          <div className="rv-title">
            <h2>
              Processo {selected + 1} de {rows.length}
            </h2>
            <span className="rv-tag">Dados fictícios</span>
          </div>
          <div className="rv-grid">
            <label className="rv-full">
              Número do processo
              <input
                value={d.number}
                disabled={d.source === "own"}
                maxLength={28}
                onChange={(e) => update({ number: e.target.value })}
              />
            </label>
            <label>
              Tipo de cálculo
              <select
                value={d.type}
                onChange={(e) =>
                  update({ type: e.target.value as RequestData["type"] })
                }
              >
                {options(calculationLabels)}
              </select>
            </label>
            <label>
              Origem
              <select
                value={d.source}
                onChange={(e) => {
                  const source = e.target.value as RequestData["source"];
                  const p = source === "own" ? prior[0] : null;
                  update({
                    source,
                    parent: p?.id || "",
                    number:
                      p?.number ??
                      (d.source === "own"
                        ? example(next + selected, now.today, settings).number
                        : d.number),
                  });
                }}
              >
                {options(sources)}
              </select>
            </label>
            {d.source !== "new" && (
              <>
                {d.source === "own" && (
                  <label className="rv-full">
                    Entrega original
                    <select
                      value={d.parent}
                      onChange={(e) => {
                        const p = prior.find((p) => p.id === e.target.value);
                        if (p) update({ parent: p.id, number: p.number });
                      }}
                    >
                      <option value="" disabled>
                        Selecione uma entrega
                      </option>
                      {prior.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id} · {pretty(p.delivered)} ·{" "}
                          {p.fee === null
                            ? "Conferir contrato"
                            : p.fee === 0
                              ? "Incluído"
                              : formatMoney(p.fee)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="rv-full">
                  O que mudou?
                  <select
                    value={d.change}
                    onChange={(e) =>
                      update({
                        change: e.target.value as RequestData["change"],
                      })
                    }
                  >
                    {options(changes)}
                  </select>
                </label>
                <p className="rv-full rv-help">
                  {d.source === "external"
                    ? "Este é um retorno para o escritório e um novo trabalho para o André."
                    : d.source === "own"
                      ? "O pedido original será preservado. A tarifa segue o contrato da entrega selecionada."
                      : "O André vai conferir a origem antes de emitir a proposta."}{" "}
                  Anexe o PDF abaixo.
                </p>
              </>
            )}
            <fieldset className="rv-full">
              <legend>Verbas envolvidas</legend>
              <div className="rv-options">
                {(Object.keys(services) as RequestData["wages"]).map((w) => (
                  <label className="rv-check" key={w}>
                    <input
                      type="checkbox"
                      checked={d.wages.includes(w)}
                      onChange={(e) =>
                        update({
                          wages: e.target.checked
                            ? [...d.wages, w]
                            : d.wages.filter((v) => v !== w),
                        })
                      }
                    />
                    {services[w]}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="rv-full">
              Documentos disponíveis
              <select
                value={d.doc}
                onChange={(e) =>
                  update({
                    doc: e.target.value as RequestData["doc"],
                    months: 0,
                    pages: 0,
                  })
                }
              >
                {options(documents)}
              </select>
            </label>
            {d.doc === "handwritten" && (
              <>
                {numberField("months", "Meses para digitar", 120)}
                {numberField("pages", "Páginas de ponto", 3000)}
              </>
            )}
            {numberField("claimants", "Reclamantes", 50, 1)}
            {numberField("casePages", "Páginas do processo", 10000, 1)}
            <label>
              Prazo processual
              <input
                type="date"
                value={d.due}
                onChange={(e) => update({ due: e.target.value })}
              />
            </label>
            <label className="rv-red">
              Quero receber em
              <input
                type="date"
                min={now.today}
                value={d.desired}
                onChange={(e) => update({ desired: e.target.value })}
              />
            </label>
            <details className="rv-full">
              <summary>Conferir prazo pela intimação</summary>
              <div className="rv-grid">
                <label>
                  Intimação
                  <input
                    type="date"
                    value={d.notice}
                    onChange={(e) => update({ notice: e.target.value })}
                  />
                </label>
                <label>
                  Ato
                  <select
                    value={d.act}
                    onChange={(e) =>
                      update({ act: e.target.value as RequestData["act"] })
                    }
                  >
                    {options({
                      challenge: "Impugnação",
                      embargo: "Embargos",
                      appeal: "Recurso",
                      other: "Outro",
                    })}
                  </select>
                </label>
                {d.act === "other" && numberField("days", "Dias úteis", 365, 1)}
                {current?.deadlineCheck && (
                  <div className="rv-full">
                    Vencimento calculado em {pretty(current.deadlineCheck)}.{" "}
                    {current.deadlineCheck !== d.due && (
                      <button
                        className="text-link"
                        onClick={() => update({ due: current.deadlineCheck })}
                      >
                        Usar esta data
                      </button>
                    )}
                  </div>
                )}
              </div>
            </details>
            <label className="rv-full">
              Instruções ao André <small>Opcional</small>
              <textarea
                maxLength={500}
                rows={2}
                value={d.notes}
                onChange={(e) => update({ notes: e.target.value })}
              />
            </label>
          </div>
          {!valid && (
            <p role="alert" className="rv-alert">
              {duplicate
                ? "Cada linha deve ter um processo diferente."
                : errors[selected] ||
                  "Confira os dados do processo " +
                    (errors.findIndex(Boolean) + 1) +
                    "."}
            </p>
          )}
        </section>
        <aside className="rv-stack">
          <section className="rv-box rv-price" aria-live="polite">
            <span className="eyebrow">Estimativa por processo</span>
            {!current ? (
              <p>Preencha os dados para recalcular.</p>
            ) : (
              <>
                <strong className="rv-total">
                  {current.issue && d.source === "unknown"
                    ? "Sob análise"
                    : formatMoney(current.total)}
                </strong>
                <p className="rv-speed">
                  <Timer size={17} /> {duration(current.minutes)} de trabalho ·{" "}
                  {current.rush ? "Urgente" : "Prazo normal"}
                </p>
                {current.issue ? (
                  <div className="rv-alert">
                    {current.issue}{" "}
                    {current.alternative &&
                      current.alternative !== d.desired &&
                      d.source !== "unknown" && (
                        <button
                          type="button"
                          onClick={() =>
                            update({ desired: current.alternative })
                          }
                        >
                          Usar {pretty(current.alternative)}
                        </button>
                      )}
                  </div>
                ) : (
                  <p className="rv-available">
                    <CalendarDays size={17} /> Entrega prevista em{" "}
                    {pretty(current.day)}
                  </p>
                )}
                <dl className="rv-prices">
                  {current.items.map((item, i) => (
                    <div key={i}>
                      <dt>{item.label}</dt>
                      <dd>{formatMoney(item.cents)}</dd>
                    </div>
                  ))}
                </dl>
                <p className="rv-help">
                  {current.earliest && !current.issue && (
                    <>
                      Conclusão estimada na fila em {pretty(current.earliest)}
                      .{" "}
                    </>
                  )}
                  Ocupação até a data solicitada · {current.load}%.
                </p>
                <p className="rv-help">
                  {end
                    ? "Contrato com pagamento no final."
                    : !current.total
                      ? "Retorno coberto, sem cobrança."
                      : "Sinal de 50% · " + formatMoney(current.deposit)}{" "}
                  Tabela fictícia v{settings.version}.
                </p>
              </>
            )}
          </section>
          {current && (
            <section className="rv-box">
              <h2>Comparar prazos</h2>
              <p className="rv-help">
                Quanto menor o prazo, maior o adicional. Corte de hoje às{" "}
                {settings.cutoff}h de Brasília.
              </p>
              {alternatives.map((line, i) => (
                <button
                  key={i}
                  className="rv-compare"
                  onClick={() =>
                    update({
                      desired: i
                        ? addBusinessDays(now.today, 4, cfg)
                        : now.today,
                    })
                  }
                >
                  <span>
                    {i ? "Em 4 dias úteis" : "Hoje"}
                    <small>
                      {pretty(
                        i ? addBusinessDays(now.today, 4, cfg) : now.today,
                      )}
                    </small>
                  </span>
                  <strong>
                    {line.issue ? "Indisponível" : formatMoney(line.total)}
                  </strong>
                  <ArrowRight size={15} />
                </button>
              ))}
              <p className="rv-help">
                O prazo de entrega respeita {settings.slack}{" "}
                {settings.slack === 1 ? "dia útil" : "dias úteis"} de folga. Se
                a data não couber, peça uma análise.
              </p>
            </section>
          )}
        </aside>
      </div>
      <section className="rv-box rv-batch">
        <div className="rv-title">
          <h2>Resumo da simulação</h2>
          <button
            className="button button-outline button-small"
            onClick={add}
            disabled={!valid || rows.length >= 30}
          >
            <Plus size={16} /> Adicionar processo
          </button>
        </div>
        <div className="rv-batch-head">
          <span>Processo e verba</span>
          <span>Prazo processual</span>
          <span>Pedido / previsão</span>
          <span>Estimativa</span>
          <span>Ações</span>
        </div>
        {rows.map((row, i) => (
          <div
            className={"rv-batch-row " + (selected === i ? "is-current" : "")}
            key={i}
          >
            <span>
              <strong>
                {i + 1}. {row.number}
              </strong>
              <small>
                {calculationLabels[row.type]} ·{" "}
                {row.wages.map((w) => services[w]).join(" · ")}{" "}
                {lines[i]?.rush && " · Urgente"}
              </small>
            </span>
            <span>
              <small className="rv-mobile">Prazo processual</small>
              {pretty(row.due)}
            </span>
            <span className="rv-red">
              {pretty(row.desired)}
              <small className={lines[i]?.day ? "rv-green" : ""}>
                {lines[i]?.day ? "Prevista " + pretty(lines[i].day) : "Revisar"}
              </small>
              {lines[i]?.earliest && (
                <small>Fila até {pretty(lines[i].earliest)}</small>
              )}
            </span>
            <strong>{lines[i] ? formatMoney(lines[i].total) : "—"}</strong>
            <div className="rv-inline">
              <button
                aria-label={"Editar processo " + (i + 1)}
                onClick={() => choose(i)}
              >
                <PenLine size={17} />
              </button>
              <button
                disabled={rows.length === 1}
                aria-label={"Remover processo " + (i + 1)}
                onClick={() => remove(i)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ))}
        <div className="rv-summary">
          <span>
            Total estimado{" "}
            <strong>{valid ? formatMoney(summary.total) : "—"}</strong>
          </span>
          <span>
            Última entrega prevista <strong>{pretty(summary.latest)}</strong>
          </span>
        </div>
        <Action
          kind="batch"
          disabled={!valid || (blocked && !review)}
          submit={
            blocked
              ? "Solicitar análise do lote"
              : rows.length > 1
                ? "Solicitar propostas"
                : "Solicitar proposta"
          }
        >
          <input name="requests" type="hidden" value={JSON.stringify(rows)} />
          <input
            name="check"
            type="hidden"
            value={JSON.stringify(
              lines.map((l) => [l.total, l.day, l.version, l.issue]),
            )}
          />
          {rows.map((row, i) =>
            row.source !== "new" ? (
              <Upload
                key={row.number + "-" + i}
                label={"PDF anterior · " + row.number}
                name={"prior" + i}
              />
            ) : null,
          )}
          {blocked && (
            <label className="rv-check">
              <input
                type="checkbox"
                name="review"
                checked={review}
                onChange={(e) => ask(e.target.checked)}
              />
              Enviar as pendências para o André sem compromisso de data ou
              valor.
            </label>
          )}
          <p className="rv-help">
            O aceite é individual. A disponibilidade será conferida antes da
            reserva. Use somente documentos fictícios de até 3 MB.
          </p>
        </Action>
      </section>
    </div>
  );
}
