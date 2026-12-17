import type { ContactStatus, Stage } from "@/lib/api";
import { STAGE_LABEL, STATUS_LABEL } from "@/lib/labels";
import styles from "./Badge.module.css";

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function StageTag({ stage }: { stage: Stage }) {
  return (
    <span className={styles.stage}>
      <span className={styles.dot} style={{ background: `var(--stage-${stage})` }} aria-hidden />
      {STAGE_LABEL[stage]}
    </span>
  );
}
