import { initials } from "@/lib/format";
import styles from "./Avatar.module.css";

// A fixed set of soft tints, picked by id so a person keeps the same colour.
const TINTS = ["#dfe3fb", "#dcefe6", "#f6e6d4", "#ece0f5", "#dff0f3", "#f4dedd"];

export function Avatar({
  person,
  size = "md",
}: {
  person: { id: number; first_name: string; last_name: string };
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      className={`${styles.avatar} ${styles[size]}`}
      style={{ background: TINTS[person.id % TINTS.length] }}
      aria-hidden
    >
      {initials(person)}
    </span>
  );
}
