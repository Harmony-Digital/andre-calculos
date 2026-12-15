import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Download,
  LockKeyhole,
  Eye,
  FileText,
  ArrowRight,
} from "lucide-react";
import { authorize } from "@/modules/auth/session";
import { formatMoney } from "@/lib/utils";
import { calculationLabels } from "@/modules/checklist/v1";
import { transaction } from "./local";
import { Action, Upload } from "./forms";
import {
  Dates,
  dateTime,
  folder,
  title,
  originLabel,
  statusLabel,
} from "./dashboard";
import { changes, documents, pretty, duration } from "./planner";
import {
  belongs,
  canRead,
  fileLabels,
  paid,
  people,
  type Operation,
  type Kind,
  type Entry,
  type Person,
} from "./workflow";
function FileRow({
  entry,
  kind,
  actor,
}: {
  entry: Entry;
  kind: Kind;
  actor: Person;
}) {
  const href = "/api/validacao/arquivos/" + entry.id + "/" + kind;
  const allowed = canRead(entry, kind, actor);
  return (
    <div className="rv-file">
      <FileText size={18} />
      <span>
        {fileLabels[kind]}
        {kind === "pjc" && entry.files[kind] === "example" && (
          <small>Exemplo sem dados importáveis</small>
        )}
      </span>
      {allowed ? (
        <div className="rv-inline">
          {kind !== "pjc" && (
            <a
              href={href + "?ver=1"}
              target="_blank"
              rel="noreferrer"
              aria-label={"Visualizar " + fileLabels[kind]}
            >
              <Eye size={16} /> Ver
            </a>
          )}
          <a href={href} download aria-label={"Baixar " + fileLabels[kind]}>
            <Download size={16} /> Baixar
          </a>
        </div>
      ) : (
        <button disabled>
          <LockKeyhole size={15} /> Baixar
        </button>
      )}
    </div>
  );
}
function Actions({
  o,
  panel,
  prior,
  defaultFee,
}: {
  o: Entry;
  panel: boolean;
  prior: Entry[];
  defaultFee: number;
}) {
  const state = o.facts.state;
  const props = { id: o.id, revision: o.revision };
  const button = (operation: Operation, submit: string) => (
    <Action {...props} operation={operation} submit={submit} />
  );
  if (o.delivered)
    return panel ? (
      <p className="rv-success">Entrega revisada em {pretty(o.delivered)}.</p>
    ) : (
      <Link className="button" href={"/app/novo-pedido?origem=" + o.id}>
        Solicitar retorno <ArrowRight size={16} />
      </Link>
    );
  if (!panel) {
    if (state === "quoted")
      return (
        <Action {...props} operation="accept" submit="Aceitar proposta">
          <label className="rv-check">
            <input name="agree" type="checkbox" required />
            Conferi os itens, o valor e a entrega. Aceito a proposta fictícia.
          </label>
        </Action>
      );
    if (state === "awaiting_client" && o.awaitingReply)
      return (
        <Action {...props} operation="answer" submit="Enviar resposta">
          <label>
            Esclarecimento
            <textarea name="note" required maxLength={500} />
          </label>
        </Action>
      );
    if (["awaiting_payment", "awaiting_documents"].includes(state))
      return (
        <>
          {!o.files.document && (
            <Action {...props} operation="document" submit="Enviar documentos">
              <Upload label="PDF do processo" />
            </Action>
          )}
          {!paid(o) &&
            (o.files.receipt ? (
              <p className="rv-success">
                Comprovante enviado. Aguarde a confirmação do André.
              </p>
            ) : (
              <Action
                {...props}
                operation="receipt"
                submit="Enviar comprovante"
              >
                <strong>
                  Pix fictício · {formatMoney(o.line.deposit - o.confirmed)}
                </strong>
                <p>Nenhuma transferência real é necessária.</p>
                <Upload label="Comprovante Pix" accept=".pdf,.jpg,.jpeg,.png" />
              </Action>
            ))}
          <p className="rv-help">
            Somente arquivos fictícios. Até 3 MB por arquivo.
          </p>
        </>
      );
    return (
      <p>
        {state === "awaiting_triage"
          ? "O André vai conferir a solicitação antes de enviar uma proposta."
          : "Acompanhe o andamento na linha do tempo."}
      </p>
    );
  }
  if (state === "awaiting_triage") {
    const classification =
      o.request.source === "unknown" ||
      (o.request.source === "own" && o.fee === null);
    return (
      <Action {...props} operation="resolve" submit="Emitir proposta revisada">
        <p>{o.line.issue}</p>
        {classification && (
          <>
            <label>
              Classificação
              <select
                name="source"
                defaultValue={o.request.source === "own" ? "own" : "external"}
              >
                <option value="external">Novo · cálculo externo</option>
                <option value="own">Retorno próprio</option>
              </select>
            </label>
            <label>
              Entrega anterior para retorno próprio
              <select name="parent" defaultValue={o.request.parent}>
                <option value="">Sem vínculo</option>
                {prior.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {pretty(p.delivered)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tarifa se o contrato anterior estiver pendente (R$)
              <input
                name="fee"
                type="number"
                min={0}
                step="0.01"
                defaultValue={defaultFee / 100}
              />
            </label>
          </>
        )}
        {o.line.deadlineCheck && o.line.deadlineCheck !== o.request.due && (
          <label className="rv-check">
            <input type="checkbox" name="deadlineChecked" required />
            Conferi a intimação e o vencimento informado pelo advogado.
          </label>
        )}
        <label>
          Data de entrega proposta
          <input
            name="desired"
            type="date"
            required
            defaultValue={o.line.alternative || o.request.desired}
          />
        </label>
        <label>
          Motivo da revisão
          <textarea name="note" required maxLength={500} />
        </label>
      </Action>
    );
  }
  if (state === "quoted")
    return (
      <>
        <p>Aguardando o aceite do advogado.</p>
        {o.request.source !== "own" && (
          <details>
            <summary>Ajustar orçamento</summary>
            <Action {...props} operation="revise" submit="Criar nova versão">
              <label>
                Novo total (R$)
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={o.line.total / 100}
                  required
                />
              </label>
              <label>
                Motivo do ajuste
                <textarea name="note" required maxLength={500} />
              </label>
            </Action>
          </details>
        )}
      </>
    );
  if (state === "awaiting_payment")
    return o.files.receipt ? (
      <Action {...props} operation="confirm" submit="Confirmar sinal recebido">
        <label>
          Total recebido até agora (R$)
          <input
            name="amount"
            type="number"
            step="0.01"
            max={o.line.deposit / 100}
            min={(o.confirmed + 1) / 100}
            defaultValue={o.line.deposit / 100}
            required
          />
        </label>
        <p className="rv-help">
          Confira o comprovante. Pagamento parcial mantém o pedido fora da fila.
        </p>
      </Action>
    ) : (
      <p>Aguardando o comprovante do advogado.</p>
    );
  if (state === "awaiting_documents")
    return <p>Aguardando o envio do processo pelo advogado.</p>;
  if (state === "awaiting_client")
    return o.awaitingReply === false ? (
      button("receive_information", "Retomar o trabalho")
    ) : (
      <p>Aguardando esclarecimentos.</p>
    );
  return (
    <>
      {state === "queued" && button("start_analysis", "Iniciar análise")}
      {state === "in_analysis" &&
        button("start_calculation", "Iniciar cálculo")}
      {(state === "in_calculation" || state === "in_adjustment") &&
        button("submit_review", "Enviar para revisão")}
      {state === "in_review" && (
        <Action {...props} operation="deliver" submit="Confirmar entrega">
          <p className="rv-help">
            Use apenas arquivos fictícios de até 3 MB. Os exemplos já estão
            selecionados.
          </p>
          <Upload name="calculation" label="PDF do cálculo" sample />
          <Upload name="opinion" label="Parecer assinado em PDF" sample />
          <Upload name="pjc" label="Arquivo .PJC" accept=".pjc" sample />
          <label className="rv-check">
            <input name="reviewed" type="checkbox" required />
            Revisei o cálculo, o arquivo PJC e a assinatura do parecer de
            demonstração.
          </label>
        </Action>
      )}
      {["in_analysis", "in_calculation", "in_review"].includes(state) && (
        <details>
          <summary>Pedir esclarecimento</summary>
          <Action
            {...props}
            operation="request_information"
            submit="Enviar pergunta"
          >
            <label>
              Mensagem ao advogado
              <textarea name="note" required maxLength={500} />
            </label>
          </Action>
        </details>
      )}
    </>
  );
}
export async function ReviewFolder({
  id,
  panel = false,
}: {
  id: string;
  panel?: boolean;
}) {
  const { user } = await authorize([panel ? "calculator" : "client"]);
  const actor = Object.values(people).find((p) => p.id === user.id)!;
  const book = transaction((b) => b);
  const o = book.orders.find((o) => o.id === id);
  if (!o || !belongs(o, actor)) notFound();
  const restricted = panel && !paid(o);
  const original = book.orders.find(
    (p) => o.request.parent === p.id && p.owner === o.owner,
  );
  const prior = book.orders.filter(
    (p) =>
      p.owner === o.owner &&
      p.request.number === o.request.number &&
      p.delivered,
  );
  const d = o.request;
  return (
    <div className="rv">
      <Link className="rv-link" href={panel ? "/painel" : "/app"}>
        <ArrowLeft size={15} />{" "}
        {panel ? "Quadro de trabalhos" : "Meus processos"}
      </Link>
      <div className="rv-heading">
        <div>
          <span className="eyebrow">
            {o.id} · {o.name}
          </span>
          <h1>{restricted ? "Conferência do pedido" : d.number}</h1>
          <p>
            {calculationLabels[d.type]} · {title(o)} · {originLabel(o)}
          </p>
        </div>
        <span className="rv-tag">{statusLabel(o)}</span>
      </div>
      <div className="rv-box">
        <Dates row={o} panel={panel} />
      </div>
      <div className="rv-two">
        <div className="rv-stack">
          <section className="rv-box">
            <div className="rv-title">
              <h2>{o.line.issue ? "Estimativa em análise" : "Proposta"}</h2>
              <small>Versão {(o.previous?.length || 0) + 1}</small>
            </div>
            <p>
              {duration(o.line.minutes)} de cálculo ·{" "}
              {o.line.rush ? "Urgente" : "Normal"} · Tabela v{o.line.version}
            </p>
            <dl className="rv-prices">
              {o.line.items.map((item, i) => (
                <div key={i}>
                  <dt>{item.label}</dt>
                  <dd>{formatMoney(item.cents)}</dd>
                </div>
              ))}
              <div>
                <dt>Total</dt>
                <dd>
                  <strong>{formatMoney(o.line.total)}</strong>
                </dd>
              </div>
              <div>
                <dt>
                  {o.exempt
                    ? o.line.total
                      ? "Contrato · pagamento ao final"
                      : "Retorno incluído"
                    : "Sinal de 50%"}
                </dt>
                <dd>{formatMoney(o.exempt ? 0 : o.line.deposit)}</dd>
              </div>
              {o.confirmed > 0 && (
                <div>
                  <dt>Recebido</dt>
                  <dd>{formatMoney(o.confirmed)}</dd>
                </div>
              )}
              <div>
                <dt>Saldo após o sinal</dt>
                <dd>
                  {formatMoney(o.line.total - (o.exempt ? 0 : o.line.deposit))}
                </dd>
              </div>
            </dl>
            {o.facts.quoteAccepted && (
              <p className="rv-green">
                Proposta aceita · contrato fictício registrado
              </p>
            )}
            <p className="rv-help">
              André Costa · Contador · CRC DEMO-000000/O · Proposta fictícia
            </p>
            {o.previous?.length && !o.facts.quoteAccepted ? (
              <p className="rv-alert">
                Confira a versão atualizada antes do aceite.{" "}
                {o.previous.at(-1)?.reason}
              </p>
            ) : null}
            {o.line.issue && <p className="rv-alert">{o.line.issue}</p>}
            {o.previous?.map((v, i) => (
              <details key={i}>
                <summary>
                  Versão {i + 1} · {formatMoney(v.line.total)}
                </summary>
                <p>
                  {pretty(v.line.day)} · {v.reason}
                </p>
                {v.line.items.map((item, j) => (
                  <p key={j}>
                    {item.label} · {formatMoney(item.cents)}
                  </p>
                ))}
              </details>
            ))}
          </section>
          <section className="rv-box">
            <h2>Documentos</h2>
            {restricted ? (
              <p>
                O processo será liberado após a confirmação do sinal. Os
                trabalhos anteriores mantêm o acesso original.
              </p>
            ) : (
              <>
                <p>
                  {documents[d.doc]} · {d.casePages}{" "}
                  {d.casePages === 1 ? "página" : "páginas"} · {d.claimants}{" "}
                  {d.claimants === 1 ? "reclamante" : "reclamantes"}
                </p>
                {d.doc === "handwritten" && (
                  <p>
                    Digitação de ponto · {d.months} meses e {d.pages} páginas
                  </p>
                )}
                {d.notes && <p>{d.notes}</p>}
                {d.source !== "new" && (
                  <p>
                    {changes[d.change]} · {originLabel(o)}
                  </p>
                )}
                {original && (
                  <Link className="rv-link" href={folder(original, panel)}>
                    Abrir original {original.id} e PJC guardado{" "}
                    <ArrowRight size={15} />
                  </Link>
                )}
                {o.files.prior && (
                  <FileRow entry={o} actor={actor} kind="prior" />
                )}
                {o.files.document ? (
                  <FileRow entry={o} actor={actor} kind="document" />
                ) : (
                  <p className="rv-help">
                    O advogado envia o PDF após o aceite.
                  </p>
                )}
              </>
            )}
            {o.files.receipt && (
              <FileRow entry={o} actor={actor} kind="receipt" />
            )}
          </section>
          {!restricted && (
            <section className="rv-box">
              <h2>Entrega</h2>
              {!paid(o) ? (
                <p>Disponível após a confirmação do pagamento de 50%</p>
              ) : !o.delivered ? (
                <p>Aguardando a revisão e a entrega do André.</p>
              ) : (
                <p className="rv-green">Entregue em {pretty(o.delivered)}</p>
              )}
              {(["calculation", "opinion", "pjc"] as const).map((kind) => (
                <FileRow key={kind} entry={o} actor={actor} kind={kind} />
              ))}
            </section>
          )}
        </div>
        <aside className="rv-stack">
          <section className="rv-box rv-next" key={o.revision}>
            <h2>Próxima ação</h2>
            <Actions
              o={o}
              panel={panel}
              prior={prior}
              defaultFee={book.settings.returnFee}
            />
          </section>
          <section className="rv-box">
            <h2>Linha do tempo</h2>
            <ol className="rv-history">
              {o.history.toReversed().map((h, i) => (
                <li key={i}>
                  <strong>{h.label}</strong>
                  <small>{dateTime(h.time)}</small>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
