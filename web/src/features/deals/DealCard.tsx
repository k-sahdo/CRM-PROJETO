"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarClock, GripVertical } from "lucide-react";
import type { Deal } from "@/lib/api";
import { daysUntil, describeDue, formatMoney, fullName } from "@/lib/format";
import { OPEN_STAGES } from "@/lib/labels";
import { Avatar } from "@/components/ui/Avatar";
import styles from "./DealCard.module.css";

interface DealCardProps {
  deal: Deal;
  onOpen: (id: number) => void;
}

export function DealCard({ deal, onOpen }: DealCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: deal.id, data: { stage: deal.stage } });

  // Mouse and touch can grab the whole card; the keyboard uses the handle,
  // so Enter on the title still opens the deal instead of starting a drag.
  const { onKeyDown, ...pointerListeners } = listeners ?? {};

  return (
    <article
      ref={setNodeRef}
      className={styles.card}
      data-dragging={isDragging || undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...pointerListeners}
    >
      <DealCardBody deal={deal} onOpen={onOpen} />
      <button
        ref={setActivatorNodeRef}
        type="button"
        className={styles.handle}
        onKeyDown={onKeyDown as React.KeyboardEventHandler | undefined}
        {...attributes}
        aria-roledescription="cartão arrastável"
        aria-label={`Mover ${deal.title}`}
      >
        <GripVertical aria-hidden />
      </button>
    </article>
  );
}

export function DealCardBody({ deal, onOpen }: DealCardProps) {
  const isOpen = OPEN_STAGES.includes(deal.stage);
  const overdue = isOpen && deal.expected_close !== null && daysUntil(deal.expected_close) < 0;

  return (
    <>
      <button type="button" className={styles.title} onClick={() => onOpen(deal.id)}>
        {deal.title}
      </button>
      {deal.company && <p className={styles.company}>{deal.company.name}</p>}
      <p className={`${styles.value} tabular`}>{formatMoney(deal.value)}</p>
      {(deal.contact || (deal.expected_close && isOpen)) && (
        <div className={styles.meta}>
          {deal.expected_close && isOpen ? (
            <span className={styles.due} data-overdue={overdue || undefined}>
              <CalendarClock aria-hidden />
              {overdue ? "Atrasado, " : "Fecha "}
              {describeDue(deal.expected_close)}
            </span>
          ) : (
            <span />
          )}
          {deal.contact && (
            <span title={fullName(deal.contact)}>
              <Avatar person={deal.contact} size="sm" />
              <span className="visually-hidden">Contato: {fullName(deal.contact)}</span>
            </span>
          )}
        </div>
      )}
    </>
  );
}
