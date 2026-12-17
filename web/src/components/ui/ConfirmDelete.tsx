"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import styles from "./ConfirmDelete.module.css";

/**
 * Two-step delete inside the panel itself. Avoids window.confirm, which
 * can't be styled and reads poorly with screen readers.
 */
export function ConfirmDelete({
  what,
  onConfirm,
  loading,
}: {
  what: string;
  onConfirm: () => void;
  loading?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (asking) cancelRef.current?.focus();
  }, [asking]);

  if (!asking) {
    return (
      <Button variant="danger" size="sm" onClick={() => setAsking(true)}>
        <Trash2 aria-hidden />
        Excluir
      </Button>
    );
  }

  return (
    <div className={styles.confirm} role="group" aria-label={`Confirmar exclusão de ${what}`}>
      <p>Excluir {what}? Isso não pode ser desfeito.</p>
      <div className={styles.actions}>
        <Button ref={cancelRef} size="sm" variant="ghost" onClick={() => setAsking(false)}>
          Manter
        </Button>
        <Button size="sm" variant="danger" loading={loading} onClick={onConfirm}>
          Excluir
        </Button>
      </div>
    </div>
  );
}
