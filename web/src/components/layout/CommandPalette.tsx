"use client";

import { Building2, CornerDownLeft, Search, User, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatMoneyShort, fullName } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import { STAGE_LABEL } from "@/lib/labels";
import styles from "./CommandPalette.module.css";

interface Result {
  key: string;
  group: "Contatos" | "Empresas" | "Negócios";
  title: string;
  detail: string;
  href: string;
}

const ICONS = { Contatos: User, Empresas: Building2, Negócios: Wallet };

async function search(query: string): Promise<Result[]> {
  const [contacts, companies, deals] = await Promise.all([
    api.listContacts({ q: query, limit: 5 }),
    api.listCompanies({ q: query, limit: 4 }),
    api.listDeals({ q: query }),
  ]);
  return [
    ...contacts.items.map((c) => ({
      key: `contact-${c.id}`,
      group: "Contatos" as const,
      title: fullName(c),
      detail: c.company?.name ?? c.email,
      href: `/contatos?id=${c.id}`,
    })),
    ...companies.items.map((c) => ({
      key: `company-${c.id}`,
      group: "Empresas" as const,
      title: c.name,
      detail: [c.industry, c.city].filter(Boolean).join(", "),
      href: `/empresas?id=${c.id}`,
    })),
    ...deals.items.slice(0, 5).map((d) => ({
      key: `deal-${d.id}`,
      group: "Negócios" as const,
      title: d.title,
      detail: `${formatMoneyShort(d.value)}, ${STAGE_LABEL[d.stage].toLowerCase()}`,
      href: `/pipeline?id=${d.id}`,
    })),
  ];
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const debounced = useDebouncedValue(query.trim(), 200);
  const router = useRouter();
  const listId = useId();

  const { data: results = [], isFetching } = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => search(debounced),
    enabled: open && debounced.length > 1,
  });

  const visible = useMemo(() => (debounced.length > 1 ? results : []), [results, debounced]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function close() {
    setQuery("");
    setActive(0);
    onClose();
  }

  function choose(result: Result | undefined) {
    if (!result) return;
    close();
    router.push(result.href);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, visible.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(visible[active]);
    }
  }

  const optionId = (index: number) => `${listId}-${index}`;

  return (
    <dialog
      ref={dialogRef}
      className={styles.palette}
      aria-label="Buscar no CRM"
      onClose={close}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className={styles.inputRow}>
        <Search aria-hidden />
        <input
          role="combobox"
          aria-expanded={visible.length > 0}
          aria-controls={listId}
          aria-activedescendant={visible.length ? optionId(active) : undefined}
          aria-autocomplete="list"
          aria-label="Buscar contatos, empresas e negócios"
          placeholder="Buscar contatos, empresas e negócios"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        <kbd>Esc</kbd>
      </div>

      <ul id={listId} role="listbox" className={styles.list} aria-label="Resultados">
        {visible.map((result, index) => {
          const Icon = ICONS[result.group];
          const header = index === 0 || visible[index - 1].group !== result.group ? result.group : null;
          return (
            <li key={result.key} role="presentation">
              {header && (
                <p className={styles.group} aria-hidden>
                  {header}
                </p>
              )}
              <div
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                className={styles.option}
                onMouseMove={() => setActive(index)}
                onClick={() => choose(result)}
              >
                <Icon aria-hidden className={styles.icon} />
                <span className={styles.title}>{result.title}</span>
                <span className={styles.detail}>{result.detail}</span>
                {index === active && <CornerDownLeft aria-hidden className={styles.enter} />}
              </div>
            </li>
          );
        })}
      </ul>

      <p className={styles.footer} role="status">
        {debounced.length < 2
          ? "Digite pelo menos duas letras."
          : isFetching && !visible.length
            ? "Buscando…"
            : visible.length
              ? `${visible.length} resultados. Use as setas e Enter para abrir.`
              : `Nada encontrado para “${debounced}”.`}
      </p>
    </dialog>
  );
}
