"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { ContactSort, ContactStatus } from "@/lib/api";
import { fullName, plural } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import { useContact, useContacts, useSaveContact } from "@/lib/queries";
import { useSearchState } from "@/lib/useSearchState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchField } from "@/components/ui/SearchField";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import toolbar from "@/components/layout/Toolbar.module.css";
import table from "@/components/ui/Table.module.css";
import { ContactDrawer } from "./ContactDrawer";
import { ContactForm } from "./ContactForm";

const PAGE_SIZE = 12;

const STATUS_FILTERS: { value: "" | ContactStatus; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "lead", label: "Leads" },
  { value: "customer", label: "Clientes" },
  { value: "inactive", label: "Inativos" },
];

export function ContactsView() {
  const { get, set } = useSearchState();
  const toast = useToast();
  const save = useSaveContact();

  // The input updates instantly; the URL and the request follow the debounced value.
  const [search, setSearch] = useState(get("q"));
  const q = useDebouncedValue(search, 300);
  const status = get("status") as "" | ContactStatus;
  const sort = (get("sort") || "name") as ContactSort;
  const page = Math.max(1, Number(get("page")) || 1);
  const openId = Number(get("id")) || null;
  const creating = get("novo") === "1";

  useEffect(() => {
    if (q !== get("q")) set({ q, page: null });
  }, [q, get, set]);

  const { data, isPending, isError, refetch } = useContacts({
    q: q || undefined,
    status: status || undefined,
    sort,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const { data: openContact } = useContact(openId);

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function sortBy(field: "name" | "created") {
    const next = sort === field ? `-${field}` : field;
    set({ sort: next === "name" ? null : next, page: null });
  }

  function ariaSort(field: "name" | "created") {
    if (sort === field) return "ascending";
    if (sort === `-${field}`) return "descending";
    return "none";
  }

  return (
    <>
      <PageHeader
        title="Contatos"
        summary={data ? plural(total, "pessoa encontrada", "pessoas encontradas") : " "}
        actions={
          <Button variant="primary" onClick={() => set({ novo: 1 })}>
            <Plus aria-hidden />
            Novo contato
          </Button>
        }
      />

      <div className={toolbar.toolbar}>
        <SearchField
          label="Buscar contatos"
          placeholder="Nome, e-mail ou empresa"
          value={search}
          onChange={setSearch}
        />
        <Segmented
          legend="Filtrar por status"
          options={STATUS_FILTERS}
          value={status}
          onChange={(value) => set({ status: value, page: null })}
        />
      </div>

      <div className={table.panel}>
        <div className={table.scroll}>
          <table className={table.table}>
            <caption className="visually-hidden">
              Lista de contatos. Selecione um nome para ver os detalhes.
            </caption>
            <thead>
              <tr>
                <th scope="col" aria-sort={ariaSort("name")}>
                  <button type="button" className={table.sortButton} onClick={() => sortBy("name")}>
                    Nome <SortIcon sort={sort} field="name" />
                  </button>
                </th>
                <th scope="col">Empresa</th>
                <th scope="col" className={table.hideSmall}>
                  E-mail
                </th>
                <th scope="col" className={table.hideSmall}>
                  Telefone
                </th>
                <th scope="col">Status</th>
                <th scope="col" className={table.hideSmall} aria-sort={ariaSort("created")}>
                  <button type="button" className={table.sortButton} onClick={() => sortBy("created")}>
                    Adicionado <SortIcon sort={sort} field="created" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {isPending &&
                Array.from({ length: 6 }, (_, index) => (
                  <tr key={index} className={table.loadingRow} aria-hidden>
                    <td colSpan={6}>
                      <span className={table.skeleton} style={{ width: `${40 + ((index * 17) % 45)}%` }} />
                    </td>
                  </tr>
                ))}
              {data?.items.map((contact) => (
                <tr key={contact.id} onClick={() => set({ id: contact.id })}>
                  <td>
                    <div className={table.primaryCell}>
                      <Avatar person={contact} />
                      <div>
                        <button
                          type="button"
                          className={table.rowButton}
                          onClick={(event) => {
                            event.stopPropagation();
                            set({ id: contact.id });
                          }}
                        >
                          {fullName(contact)}
                        </button>
                        {contact.job_title && <span className={table.sub}>{contact.job_title}</span>}
                      </div>
                    </div>
                  </td>
                  <td className={table.secondary}>{contact.company?.name ?? "—"}</td>
                  <td className={`${table.secondary} ${table.hideSmall}`}>{contact.email}</td>
                  <td className={`${table.secondary} ${table.hideSmall} tabular`}>{contact.phone ?? "—"}</td>
                  <td>
                    <StatusBadge status={contact.status} />
                  </td>
                  <td className={`${table.secondary} ${table.hideSmall} tabular`}>
                    {new Date(contact.created_at).toLocaleDateString("pt-BR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isError && (
          <EmptyState
            title="Não foi possível carregar os contatos"
            action={<Button onClick={() => refetch()}>Tentar de novo</Button>}
          >
            Verifique sua conexão ou se a API está rodando.
          </EmptyState>
        )}

        {data && total === 0 && (
          <EmptyState
            title={q || status ? "Nenhum contato com esses filtros" : "Nenhum contato ainda"}
            action={
              q || status ? (
                <Button
                  onClick={() => {
                    setSearch("");
                    set({ q: null, status: null, page: null });
                  }}
                >
                  Limpar filtros
                </Button>
              ) : (
                <Button variant="primary" onClick={() => set({ novo: 1 })}>
                  Adicionar o primeiro contato
                </Button>
              )
            }
          >
            {q ? `Nada encontrado para “${q}”. Confira a grafia ou busque pelo e-mail.` : undefined}
          </EmptyState>
        )}

        {pages > 1 && (
          <nav className={table.pager} aria-label="Paginação">
            <span>
              Página {page} de {pages}
            </span>
            <div>
              <Button size="sm" disabled={page === 1} onClick={() => set({ page: page - 1 })}>
                Anterior
              </Button>
              <Button size="sm" disabled={page === pages} onClick={() => set({ page: page + 1 })}>
                Próxima
              </Button>
            </div>
          </nav>
        )}
      </div>

      {openContact && openId === openContact.id && (
        <ContactDrawer key={openContact.id} contact={openContact} onClose={() => set({ id: null })} />
      )}

      <Dialog
        open={creating}
        onClose={() => set({ novo: null })}
        title="Novo contato"
        description="Só nome, sobrenome e e-mail são obrigatórios."
        footer={
          <>
            <Button variant="ghost" onClick={() => set({ novo: null })}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="new-contact" loading={save.isPending}>
              Adicionar contato
            </Button>
          </>
        }
      >
        <ContactForm
          id="new-contact"
          onError={(message) => toast(message, "error")}
          onSubmit={(input) =>
            save.mutateAsync({ input }).then((contact) => {
              toast("Contato adicionado");
              set({ novo: null, id: contact.id });
            })
          }
        />
      </Dialog>
    </>
  );
}

function SortIcon({ sort, field }: { sort: ContactSort; field: "name" | "created" }) {
  if (sort === field) return <ArrowUp aria-hidden />;
  if (sort === `-${field}`) return <ArrowDown aria-hidden />;
  return <ArrowUpDown aria-hidden />;
}
