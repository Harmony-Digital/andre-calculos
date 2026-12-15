"use client";

import { useState, useTransition, type DragEvent } from "react";
import { Columns3, List, GripVertical, Check, ArrowRight } from "lucide-react";
import { moveLaunchTask } from "@/modules/launch-plan/actions";
import { launchGroups } from "@/modules/launch-plan/catalog";
import {
  launchStatuses,
  launchStatusLabels,
  type LaunchTask,
  type LaunchStatus,
} from "@/modules/launch-plan/types";
import styles from "./launch-plan-board.module.css";

export function LaunchPlanBoard({
  initialTasks,
  error,
}: {
  initialTasks: LaunchTask[];
  error?: string;
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [group, setGroup] = useState("all");
  const [view, setView] = useState<"board" | "list">("board");
  const [pending, start] = useTransition();
  const [moving, setMoving] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<LaunchStatus | null>(null);
  const [notice, setNotice] = useState({ message: "", error: false });
  const filtered = tasks.filter(
    (task) => group === "all" || task.group === group,
  );
  const done = tasks.filter((task) => task.status === "done").length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const blocked = pending || !!error;

  function move(task: LaunchTask, status: LaunchStatus) {
    if (blocked || task.status === status) return;
    setMoving(task.key);
    setNotice({ message: "", error: false });
    start(async () => {
      try {
        const form = new FormData();
        form.set("taskKey", task.key);
        form.set("status", status);
        form.set("revision", String(task.revision));
        const result = await moveLaunchTask({}, form);
        if (result.success && result.task) {
          const saved = result.task;
          setTasks((current) =>
            current.map((item) =>
              item.key === saved.key ? { ...item, ...saved } : item,
            ),
          );
          setNotice({
            message: `${task.title}: movida para ${launchStatusLabels[saved.status]}.`,
            error: false,
          });
        } else {
          setNotice({
            message:
              result.message ||
              "Não foi possível confirmar o salvamento. Recarregue o planejamento para conferir antes de tentar novamente.",
            error: true,
          });
        }
      } catch {
        setNotice({
          message:
            "Não foi possível confirmar o salvamento. Recarregue o planejamento para conferir antes de tentar novamente.",
          error: true,
        });
      } finally {
        setMoving(null);
      }
    });
  }

  function drop(event: DragEvent, status: LaunchStatus) {
    event.preventDefault();
    setDropTarget(null);
    const key = event.dataTransfer.getData("text/plain");
    const task = tasks.find((item) => item.key === key);
    if (task) move(task, status);
  }

  function card(task: LaunchTask) {
    const category = launchGroups.find((item) => item.key === task.group);
    return (
      <article
        key={task.key}
        className={`${styles.card} ${moving === task.key ? styles.saving : ""}`}
        data-task-key={task.key}
        draggable={!blocked}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", task.key);
          event.dataTransfer.effectAllowed = "move";
        }}
        onDragEnd={() => setDropTarget(null)}
        aria-busy={moving === task.key}
      >
        <div className={styles.cardTop}>
          <span className={styles.category}>{category?.label}</span>
          <GripVertical size={16} aria-hidden="true" />
        </div>
        <details className={styles.details}>
          <summary>
            <h3>{task.title}</h3>
          </summary>
          <p>{task.description}</p>
          <h4>O que fazer</h4>
          <ul>
            {task.checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {!!task.dependsOn?.length && (
            <p className={styles.dependency}>
              <strong>Prepare antes:</strong>{" "}
              {task.dependsOn
                .map(
                  (key) => tasks.find((item) => item.key === key)?.title || key,
                )
                .join("; ")}
              .
            </p>
          )}
        </details>
        <p className={styles.owner}>Participação: {task.ownerLabel}</p>
        <label className={styles.statusLabel}>
          <span className="sr-only">Situação de {task.title}</span>
          <select
            aria-label={`Situação de ${task.title}`}
            value={task.status}
            disabled={blocked}
            onChange={(event) => move(task, event.target.value as LaunchStatus)}
          >
            {launchStatuses.map((status) => (
              <option key={status} value={status}>
                {launchStatusLabels[status]}
              </option>
            ))}
          </select>
          {moving === task.key && <small>Salvando…</small>}
        </label>
      </article>
    );
  }

  return (
    <div className={styles.plan}>
      <section className={styles.introduction} aria-labelledby="launch-start">
        <div>
          <span className="eyebrow">Da demonstração ao lançamento</span>
          <h2 id="launch-start">Um passo de cada vez.</h2>
          <p>
            A plataforma é o começo. Aqui você acompanha as decisões e os
            materiais que faltam para apresentar o serviço e começar a vender.
            Abra uma tarefa para ver suas orientações.
          </p>
        </div>
        <div className={styles.progress}>
          <strong>
            {done}
            <span> / {tasks.length}</span>
          </strong>
          <span>tarefas concluídas</span>
          <progress
            max={tasks.length || 1}
            value={done}
            aria-label="Tarefas do lançamento concluídas"
          />
          <small>{percent}% deste planejamento</small>
        </div>
      </section>

      <div className={styles.toolbar}>
        <div
          className={styles.filters}
          role="group"
          aria-label="Filtrar por grupo"
        >
          <button
            type="button"
            aria-pressed={group === "all"}
            onClick={() => setGroup("all")}
          >
            Todos os grupos
          </button>
          {launchGroups.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={group === item.key}
              onClick={() => setGroup(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div
          className={styles.views}
          role="group"
          aria-label="Visualização do planejamento"
        >
          <button
            type="button"
            aria-pressed={view === "board"}
            onClick={() => setView("board")}
          >
            <Columns3 size={16} aria-hidden="true" /> Quadro
          </button>
          <button
            type="button"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
          >
            <List size={16} aria-hidden="true" /> Lista
          </button>
        </div>
      </div>
      <p className={styles.hint}>
        Arraste uma tarefa para outra coluna ou altere a situação no próprio
        cartão. Suas alterações são salvas ao mover.
      </p>
      {error && (
        <div className="notice" role="alert">
          {error} As movimentações estão indisponíveis; nenhuma alteração será
          apresentada como salva.
        </div>
      )}
      {notice.message && (
        <p
          className={notice.error ? "notice" : styles.confirmation}
          role={notice.error ? "alert" : "status"}
        >
          {notice.message}
        </p>
      )}

      {view === "board" ? (
        <div className={styles.board}>
          {launchStatuses.map((status) => {
            const column = filtered.filter((task) => task.status === status);
            return (
              <section
                key={status}
                aria-label={launchStatusLabels[status]}
                className={`${styles.column} ${dropTarget === status ? styles.dropTarget : ""}`}
                onDragOver={(event) => {
                  if (!blocked) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    setDropTarget(status);
                  }
                }}
                onDrop={(event) => drop(event, status)}
              >
                <header className={styles.columnHeading}>
                  <span
                    className={`${styles.dot} ${styles[status]}`}
                    aria-hidden="true"
                  >
                    {status === "done" && <Check size={10} />}
                  </span>
                  <h2>{launchStatusLabels[status]}</h2>
                  <span className={styles.count}>{column.length}</span>
                </header>
                <div className={styles.cards}>{column.map(card)}</div>
                {!column.length && (
                  <p className={styles.empty}>
                    Nenhuma tarefa aqui.
                    <br />
                    Mova um cartão quando estiver pronto.
                  </p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className={styles.groupList}>
          {launchGroups
            .filter((item) => group === "all" || group === item.key)
            .map((item) => (
              <section
                key={item.key}
                aria-labelledby={`launch-group-${item.key}`}
              >
                <div className={styles.groupHeading}>
                  <h2 id={`launch-group-${item.key}`}>{item.label}</h2>
                  <p>{item.description}</p>
                </div>
                <div className={styles.listCards}>
                  {filtered.filter((task) => task.group === item.key).map(card)}
                </div>
              </section>
            ))}
        </div>
      )}
      <p className={styles.footnote}>
        <ArrowRight size={16} aria-hidden="true" /> Marcar uma tarefa como feita
        organiza o trabalho; não publica materiais nem ativa pagamentos ou
        envios.
      </p>
    </div>
  );
}
