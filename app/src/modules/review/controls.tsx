import { readBook, reviewSession } from "./repository";
import { Action } from "./forms";
import { people, fileLabels } from "./workflow";
import { dateTime } from "./dashboard";
import { services } from "./planner";
export async function SettingsPage({ clients = false }: { clients?: boolean }) {
  const session = await reviewSession(["calculator"]);
  const { settings: s, clients: list } = await readBook(session, (b) => b);
  if (clients)
    return (
      <div className="rv">
        <h1>Contratos dos clientes</h1>
        <p>
          Condições de demonstração para as próximas propostas. O retorno
          considera o acordo da entrega original.
        </p>
        {Object.entries(list).map(([key, client]) => (
          <section className="rv-box" key={key}>
            <h2>
              {Object.values(people).find((person) => person.id === key)?.name}
            </h2>
            <Action kind="settings" submit="Salvar contrato">
              <input type="hidden" name="client" value={key} />
              <input type="hidden" name="version" value={s.version} />
              <label className="rv-check">
                <input type="checkbox" name="end" defaultChecked={client.end} />
                Pagamento no final, sem sinal
              </label>
              <label>
                Tarifa de retorno em reais · zero para isenção
                <input
                  name="fee"
                  type="number"
                  min="0"
                  step=".01"
                  defaultValue={(client.fee ?? s.returnFee) / 100}
                  required
                />
              </label>
              <label className="rv-check">
                <input
                  type="checkbox"
                  name="unknown"
                  defaultChecked={client.fee === null}
                />
                Conferir tarifa individualmente
              </label>
            </Action>
          </section>
        ))}
      </div>
    );
  return (
    <div className="rv">
      <div>
        <span className="eyebrow">Condições fictícias · v{s.version}</span>
        <h1>Agenda e preços</h1>
        <p>
          O simulador usa o horário de Brasília, dias úteis, feriados e recesso.
          As mudanças preservam propostas aceitas.
        </p>
      </div>
      <section className="rv-box">
        <Action kind="settings" submit="Salvar nova tabela">
          <input type="hidden" name="version" value={s.version} />
          <h2>Capacidade e prazos</h2>
          <div className="rv-grid">
            <label>
              Minutos de produção por dia
              <input
                name="minutes"
                type="number"
                min={120}
                max={1440}
                defaultValue={s.minutes}
                required
              />
            </label>
            <label>
              Corte para hoje (hora cheia)
              <input
                name="cutoff"
                type="number"
                min={1}
                max={23}
                defaultValue={s.cutoff}
                required
              />
            </label>
            <label>
              Folga em dias úteis
              <input
                name="slack"
                type="number"
                min="1"
                max="10"
                defaultValue={s.slack}
                required
              />
            </label>
            <label>
              Suspensão adicional opcional
              <input
                name="suspension"
                type="date"
                defaultValue={s.suspension}
              />
            </label>
            <label>
              Adicional máximo de ocupação (%)
              <input
                name="busyPercent"
                type="number"
                min={0}
                max={90}
                defaultValue={s.busyPercent}
                required
              />
            </label>
            <label>
              Piso em reais
              <input
                name="floor"
                type="number"
                min={10}
                max={10000}
                step=".01"
                defaultValue={s.floor / 100}
                required
              />
            </label>
            <label>
              Retorno sugerido em reais
              <input
                name="returnFee"
                type="number"
                min={0}
                max={10000}
                step=".01"
                defaultValue={s.returnFee / 100}
                required
              />
            </label>
          </div>
          <h2>Tempo e valor por serviço</h2>
          <p className="rv-help">
            A urgência diminui até o quarto dia útil. A fila abaixo de 20% dá
            desconto de 5%, respeitando o piso. A partir de 45% incide metade do
            adicional e a partir de 75%, o total.
          </p>
          {Object.entries(s.services).map(([key, value]) => (
            <fieldset key={key}>
              <legend>{services[key as keyof typeof services]}</legend>
              <div className="rv-grid rv-three">
                <label>
                  Tempo (min)
                  <input
                    type="number"
                    min={30}
                    max={1440}
                    name={key + "-minutes"}
                    defaultValue={value.minutes}
                    required
                  />
                </label>
                <label>
                  Base (R$)
                  <input
                    type="number"
                    min={10}
                    max={10000}
                    step=".01"
                    name={key + "-base"}
                    defaultValue={value.base / 100}
                    required
                  />
                </label>
                <label>
                  Urgência hoje (%)
                  <input
                    type="number"
                    min={0}
                    max={300}
                    name={key + "-rush"}
                    defaultValue={value.rush}
                    required
                  />
                </label>
              </div>
            </fieldset>
          ))}
        </Action>
      </section>
    </div>
  );
}
export async function AuditPage() {
  const session = await reviewSession(["calculator"]);
  const audit = await readBook(session, (b) => b.audit);
  return (
    <div className="rv">
      <h1>Acessos a arquivos</h1>
      <section className="rv-box">
        <h2>Histórico de autorizações</h2>
        {!audit.length && <p>Nenhuma visualização ou download registrado.</p>}
        {audit.map((a, i) => (
          <div key={i} className="rv-list">
            <span>
              {a.id} · {fileLabels[a.kind]}
            </span>
            <span>{a.name}</span>
            <span>{a.mode}</span>
            <small>{dateTime(a.at)}</small>
          </div>
        ))}
      </section>
    </div>
  );
}
