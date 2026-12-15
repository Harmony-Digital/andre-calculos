import { reviewLesson } from "@/modules/review/training";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  GitBranch,
} from "lucide-react";
import {
  deliveryChecklist,
  trainingStages,
  trainingSteps,
  type TrainingStep,
} from "@/modules/training/content";
import styles from "./training-guide.module.css";

function DiagramNode({ step }: { step: TrainingStep }) {
  return (
    <a
      href={`#${step.id}`}
      data-flow-step={step.id}
      className={`${styles.node} ${step.role === "calculator" ? styles.calculatorNode : ""}`}
    >
      <span className={styles.nodeMeta}>
        <span className={styles.code}>{step.code}</span>
        <span>{step.role === "lawyer" ? "Advogado" : "André"}</span>
      </span>
      <strong>{step.shortTitle}</strong>
      <span>{step.summary}</span>
      <span className={styles.nodeAction}>
        Ver o passo a passo <ArrowDown size={14} aria-hidden="true" />
      </span>
    </a>
  );
}

export function TrainingGuide({ review = false }: { review?: boolean }) {
  const steps = review ? trainingSteps.map(reviewLesson) : trainingSteps;
  return (
    <div className={styles.guide}>
      <header className={styles.intro}>
        <span className="eyebrow">Guia de uso do André</span>
        <h1>Como funciona</h1>
        <p className={styles.lead}>
          Do primeiro pedido à entrega, cada etapa tem um lugar.
        </p>
        <p>
          O advogado solicita e acompanha. Você analisa, calcula no PJe-Calc,
          revisa e entrega. Use o mapa para entender a relação entre as duas
          áreas e, depois, siga as instruções de cada etapa.
        </p>
        <div className={styles.jumpLinks}>
          <a className="button" href="#fluxograma">
            Explorar o fluxo <ArrowDown size={16} aria-hidden="true" />
          </a>
          <a className="text-link" href="#treinamento">
            Ir ao treinamento
          </a>
        </div>
      </header>

      <aside className={styles.context} aria-label="Antes de começar">
        <strong>Antes de começar</strong>
        <p>
          Na demonstração, use somente processos fictícios. Os novos orçamentos
          são simulações; cobranças e envios reais de e-mail e WhatsApp estão
          desligados. Leitura por IA e validação automática de assinatura são
          etapas futuras, não ações deste guia.
        </p>
      </aside>

      <section
        id="fluxograma"
        className={styles.flow}
        aria-labelledby="flow-title"
        tabIndex={-1}
      >
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.kicker}>01 · Visão do conjunto</span>
            <h2 id="flow-title">Duas áreas, um mesmo processo</h2>
          </div>
          <p>
            Leia de cima para baixo. Clique em qualquer bloco para abrir a
            explicação completa logo abaixo.
          </p>
        </div>
        <div className={styles.laneHeadings} aria-hidden="true">
          <span>Área do advogado</span>
          <span>Trabalho do André</span>
        </div>
        <nav
          className={styles.diagram}
          aria-label="Fluxograma do advogado e do André"
        >
          {trainingStages.map((stage, index) => {
            const lawyer = steps.find((step) => step.id === stage.lawyer)!;
            const calculator = steps.find(
              (step) => step.id === stage.calculator,
            )!;
            return (
              <div className={styles.stage} key={stage.title}>
                <p className={styles.stageTitle}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {stage.title}
                </p>
                <div className={styles.nodePair}>
                  <DiagramNode step={lawyer} />
                  <span
                    className={`${styles.handoff} ${stage.handoff === "left" ? styles.reverseHandoff : ""}`}
                    aria-hidden="true"
                  >
                    {stage.handoff === "left" ? <ArrowLeft /> : <ArrowRight />}
                  </span>
                  <DiagramNode step={calculator} />
                </div>
                {"decision" in stage && stage.decision === "entry" && (
                  <div className={styles.decision}>
                    <span className={styles.decisionIcon} aria-hidden="true">
                      <GitBranch size={22} />
                    </span>
                    <div>
                      <strong>O pedido está pronto para entrar na fila?</strong>
                      <p>
                        Proposta aceita e documento mínimo confirmado. Além
                        disso, sinal recebido ou cliente com contrato.
                      </p>
                      <div className={styles.branches}>
                        <a href="#advogado-contratacao">
                          <b>Ainda não</b> · completar o que falta
                        </a>
                        <a href="#andre-analise">
                          <b>Sim</b> · iniciar a análise{" "}
                          <ArrowDown size={14} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
                {"decision" in stage && stage.decision === "review" && (
                  <div className={styles.decision}>
                    <span className={styles.decisionIcon} aria-hidden="true">
                      <GitBranch size={22} />
                    </span>
                    <div>
                      <strong>O cálculo e os arquivos estão conferidos?</strong>
                      <p>
                        A revisão e a assinatura do André vêm antes da entrega
                        ao advogado.
                      </p>
                      <div className={styles.branches}>
                        <a href="#andre-calculo">
                          <b>Ainda não</b> · corrigir e revisar
                        </a>
                        <a href="#andre-entrega">
                          <b>Sim</b> · confirmar a entrega{" "}
                          <ArrowDown size={14} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
                {index < trainingStages.length - 1 && (
                  <span className={styles.stageArrow} aria-hidden="true">
                    <ArrowDown size={22} />
                  </span>
                )}
              </div>
            );
          })}
        </nav>
        <div className={styles.loopNote}>
          <ArrowUp size={18} aria-hidden="true" />
          <p>
            Uma atualização abre outro pedido e retoma o ciclo pela contratação
            e análise. A entrega e o PJC anteriores continuam preservados.
          </p>
          <a href="#andre-atualizacao" className="text-link">
            Entender a retomada
          </a>
        </div>
      </section>

      <section
        id="treinamento"
        className={styles.training}
        aria-labelledby="training-title"
        tabIndex={-1}
      >
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.kicker}>02 · Treinamento</span>
            <h2 id="training-title">O que fazer em cada etapa</h2>
          </div>
          <p>
            Os códigos são os mesmos do mapa. Comece pelo fluxo do advogado e,
            em seguida, acompanhe sua rotina de execução.
          </p>
        </div>
        {(["lawyer", "calculator"] as const).map((role) => (
          <div className={styles.trainingGroup} key={role}>
            <div className={styles.groupHeading}>
              <span>{role === "lawyer" ? "A" : "B"}</span>
              <div>
                <h3>
                  {role === "lawyer"
                    ? "Entenda a jornada do advogado"
                    : "Sua rotina, do orçamento à entrega"}
                </h3>
                <p>
                  {role === "lawyer"
                    ? "O que ele vê, informa e acompanha na área dele."
                    : "As ações que dependem da sua conferência e responsabilidade técnica."}
                </p>
              </div>
            </div>
            {steps
              .filter((step) => step.role === role)
              .map((step) => (
                <section
                  id={step.id}
                  key={step.id}
                  data-training-step={step.id}
                  tabIndex={-1}
                  aria-labelledby={`${step.id}-title`}
                  className={styles.trainingStep}
                >
                  <header className={styles.stepHeading}>
                    <span className={styles.detailCode}>{step.code}</span>
                    <div>
                      <h3 id={`${step.id}-title`}>{step.title}</h3>
                      <p>{step.where}</p>
                    </div>
                  </header>
                  <ol className={styles.actions}>
                    {step.actions.map((action) => (
                      <li key={action}>{action}</li>
                    ))}
                  </ol>
                  {step.attention && (
                    <div className={styles.attention}>
                      <strong>Atenção nesta etapa</strong>
                      <p>{step.attention}</p>
                    </div>
                  )}
                  <div className={styles.result}>
                    <Check size={18} aria-hidden="true" />
                    <p>
                      <strong>Ao terminar:</strong> {step.result}
                    </p>
                  </div>
                  <footer className={styles.stepFooter}>
                    {step.link && (
                      <Link className="text-link" href={step.link.href}>
                        {step.link.label}{" "}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    )}
                    <a href="#fluxograma" className={styles.returnLink}>
                      Voltar ao mapa <ArrowUp size={14} aria-hidden="true" />
                    </a>
                  </footer>
                </section>
              ))}
          </div>
        ))}
      </section>

      <section
        className={styles.deliveryChecklist}
        aria-labelledby="delivery-check-title"
      >
        <div>
          <span className={styles.kicker}>Conferência final</span>
          <h2 id="delivery-check-title">Antes de confirmar uma entrega</h2>
          <p>
            Use esta lista como última leitura. A confirmação no pedido continua
            sendo necessária.
          </p>
        </div>
        <ul>
          {deliveryChecklist.map((item) => (
            <li key={item}>
              <Check size={18} aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className={styles.closing}>
        <p>
          Para organizar marca, preços, divulgação e os próximos passos do
          lançamento, use o planejamento.
        </p>
        <Link className="text-link" href="/painel/planejamento">
          Abrir planejamento <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
