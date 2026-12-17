"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { STAGES, type Deal, type Stage } from "@/lib/api";
import { formatMoneyShort, plural } from "@/lib/format";
import { OPEN_STAGES, STAGE_LABEL } from "@/lib/labels";
import { DealCard, DealCardBody } from "./DealCard";
import cardStyles from "./DealCard.module.css";
import styles from "./PipelineBoard.module.css";

type Columns = Record<Stage, Deal[]>;

function groupByStage(deals: Deal[]): Columns {
  const columns = Object.fromEntries(STAGES.map((stage) => [stage, [] as Deal[]])) as Columns;
  for (const deal of deals) columns[deal.stage].push(deal);
  for (const stage of STAGES) columns[stage].sort((a, b) => a.position - b.position);
  return columns;
}

const isStage = (id: UniqueIdentifier): id is Stage => STAGES.includes(id as Stage);

function findStage(columns: Columns, id: UniqueIdentifier): Stage | undefined {
  if (isStage(id)) return id;
  return STAGES.find((stage) => columns[stage].some((deal) => deal.id === id));
}

/**
 * The board may be filtered, so the index inside the visible column is not
 * the real position. Anchor the drop to the card it landed before instead.
 */
function serverPosition(visible: Deal[], index: number, moving: Deal, stage: Stage) {
  const rest = visible.filter((deal) => deal.id !== moving.id);
  let position: number;
  if (index < rest.length) position = rest[index].position;
  else position = rest.length ? rest[rest.length - 1].position + 1 : 0;
  // The API removes the card before inserting it, which shifts the cards below.
  if (moving.stage === stage && position > moving.position) position -= 1;
  return position;
}

interface PipelineBoardProps {
  deals: Deal[];
  onMove: (id: number, stage: Stage, position: number) => void;
  onOpen: (id: number) => void;
  onCreate: (stage: Stage) => void;
}

export function PipelineBoard({ deals, onMove, onOpen, onCreate }: PipelineBoardProps) {
  const committed = useMemo(() => groupByStage(deals), [deals]);
  // While dragging, the board shows a local copy that follows the pointer.
  const [draft, setDraft] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const columns = draft ?? committed;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const openTotal = OPEN_STAGES.reduce(
    (sum, stage) => sum + committed[stage].reduce((s, deal) => s + deal.value, 0),
    0,
  );

  const activeDeal = activeId ? deals.find((deal) => deal.id === activeId) : undefined;

  function onDragStart({ active }: DragStartEvent) {
    setActiveId(Number(active.id));
    setDraft(committed);
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over || !draft) return;
    const from = findStage(draft, active.id);
    const to = findStage(draft, over.id);
    if (!from || !to || from === to) return;

    // Crossing into another column: move the card there in the local copy.
    setDraft((current) => {
      if (!current) return current;
      const moving = current[from].find((deal) => deal.id === active.id);
      if (!moving) return current;
      const target = current[to];
      const overIndex = target.findIndex((deal) => deal.id === over.id);
      const index = overIndex === -1 ? target.length : overIndex;
      return {
        ...current,
        [from]: current[from].filter((deal) => deal.id !== active.id),
        [to]: [...target.slice(0, index), moving, ...target.slice(index)],
      };
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const snapshot = draft;
    setDraft(null);
    setActiveId(null);
    if (!over || !snapshot) return;

    const original = deals.find((deal) => deal.id === active.id);
    const stage = findStage(snapshot, over.id);
    if (!original || !stage) return;

    const column = snapshot[stage];
    const currentIndex = column.findIndex((deal) => deal.id === active.id);
    const overIndex = column.findIndex((deal) => deal.id === over.id);
    const index = overIndex === -1 ? column.length - 1 : overIndex;

    // Final order of the visible column after the drop.
    const ordered = [...column];
    if (currentIndex !== -1) {
      ordered.splice(currentIndex, 1);
      ordered.splice(index, 0, original);
    }
    const visibleIndex = ordered.findIndex((deal) => deal.id === original.id);
    const committedColumn = committed[stage];
    const unchanged =
      original.stage === stage && committedColumn.findIndex((d) => d.id === original.id) === visibleIndex;
    if (unchanged) return;

    onMove(original.id, stage, serverPosition(ordered, visibleIndex, original, stage));
  }

  const titleOf = (id: UniqueIdentifier) => deals.find((deal) => deal.id === id)?.title ?? "cartão";

  const describePlace = (id: UniqueIdentifier | undefined) => {
    if (id === undefined) return "fora de uma coluna";
    const stage = findStage(columns, id);
    if (!stage) return "fora de uma coluna";
    const index = columns[stage].findIndex((deal) => deal.id === id);
    return `${STAGE_LABEL[stage]}, posição ${index === -1 ? columns[stage].length + 1 : index + 1}`;
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `${titleOf(active.id)} selecionado. Use as setas para mover e espaço para soltar.`,
    onDragOver: ({ active, over }) => `${titleOf(active.id)} está em ${describePlace(over?.id)}.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} solto em ${describePlace(over.id)}.`
        : `${titleOf(active.id)} voltou ao lugar.`,
    onDragCancel: ({ active }) => `Movimento cancelado. ${titleOf(active.id)} voltou ao lugar.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setDraft(null);
        setActiveId(null);
      }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Para mover um negócio, pressione espaço ou Enter no botão de mover, use as setas para escolher a coluna e a posição, e pressione espaço de novo para soltar. Esc cancela.",
        },
      }}
    >
      <div className={styles.board}>
        {STAGES.map((stage) => (
          <Column
            key={stage}
            stage={stage}
            deals={columns[stage]}
            openTotal={openTotal}
            onOpen={onOpen}
            onCreate={onCreate}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}>
        {activeDeal && (
          <div className={cardStyles.overlay}>
            <div className={cardStyles.card}>
              <DealCardBody deal={activeDeal} onOpen={() => {}} />
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

interface ColumnProps {
  stage: Stage;
  deals: Deal[];
  openTotal: number;
  onOpen: (id: number) => void;
  onCreate: (stage: Stage) => void;
}

function Column({ stage, deals, openTotal, onOpen, onCreate }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((sum, deal) => sum + deal.value, 0);
  const isOpenStage = OPEN_STAGES.includes(stage);
  const share = isOpenStage && openTotal ? total / openTotal : 0;
  const headingId = `etapa-${stage}-titulo`;

  return (
    <section
      id={`etapa-${stage}`}
      className={styles.column}
      data-stage={stage}
      aria-labelledby={headingId}
      style={{ "--stage-color": `var(--stage-${stage})` } as React.CSSProperties}
    >
      <header className={styles.columnHeader}>
        <h2 id={headingId} className={styles.columnTitle}>
          {STAGE_LABEL[stage]}
          <span className={styles.count}>
            <span aria-hidden>{deals.length}</span>
            <span className="visually-hidden">, {plural(deals.length, "negócio", "negócios")}</span>
          </span>
        </h2>
        <p className={`${styles.total} tabular`}>{formatMoneyShort(total)}</p>
        {isOpenStage && (
          <div
            className={styles.share}
            role="img"
            aria-label={`${Math.round(share * 100)}% do valor em aberto`}
          >
            <span style={{ width: `${share * 100}%` }} />
          </div>
        )}
      </header>

      <SortableContext id={stage} items={deals.map((deal) => deal.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={styles.cards} data-over={isOver || undefined}>
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} onOpen={onOpen} />
          ))}
          {deals.length === 0 && <p className={styles.empty}>Arraste um negócio para cá</p>}
        </div>
      </SortableContext>

      {isOpenStage && (
        <button type="button" className={styles.add} onClick={() => onCreate(stage)}>
          <Plus aria-hidden />
          Adicionar<span className="visually-hidden"> em {STAGE_LABEL[stage]}</span>
        </button>
      )}
    </section>
  );
}
