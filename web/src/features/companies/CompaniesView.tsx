"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { formatMoney, plural } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import { useCompanies, useCompany, useIndustries, useSaveCompany } from "@/lib/queries";
import { useSearchState } from "@/lib/useSearchState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchField } from "@/components/ui/SearchField";
import { useToast } from "@/components/ui/Toast";
import toolbar from "@/components/layout/Toolbar.module.css";
import table from "@/components/ui/Table.module.css";
import { CompanyDrawer } from "./CompanyDrawer";
import { CompanyForm } from "./CompanyForm";
import styles from "./CompaniesView.module.css";

export function CompaniesView() {
  const { get, set } = useSearchState();
  const toast = useToast();
  const save = useSaveCompany();

  const [search, setSearch] = useState(get("q"));
  const q = useDebouncedValue(search, 300);
  const industry = get("setor");
  const openId = Number(get("id")) || null;
  const creating = get("novo") === "1";

  useEffect(() => {
    if (q !== get("q")) set({ q });
  }, [q, get, set]);

  const { data, isPending, isError, refetch } = useCompanies({
    q: q || undefined,
    industry: industry || undefined,
    limit: 200,
  });
  const { data: industries = [] } = useIndustries();
  const { data: openCompany } = useCompany(openId);

  // Bar length in the "Em aberto" column is relative to the biggest account.
  const maxOpen = Math.max(1, ...(data?.items.map((c) => c.open_deal_value) ?? [0]));

  return (
    <>
      <PageHeader
        title="Empresas"
        summary={data ? plural(data.total, "empresa", "empresas") : " "}
        actions={
          <Button variant="primary" onClick={() => set({ novo: 1 })}>
            <Plus aria-hidden />
            Nova empresa
          </Button>
        }
      />

      <div className={toolbar.toolbar}>
        <SearchField
          label="Buscar empresas"
          placeholder="Nome, site ou cidade"
          value={search}
          onChange={setSearch}
        />
        <label className="visually-hidden" htmlFor="industry-filter">
          Filtrar por setor
        </label>
        <Select
          id="industry-filter"
          className={styles.industry}
          value={industry}
          onChange={(event) => set({ setor: event.target.value })}
        >
          <option value="">Todos os setores</option>
          {industries.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </div>

      <div className={table.panel}>
        <div className={table.scroll}>
          <table className={table.table}>
            <caption className="visually-hidden">Lista de empresas, em ordem alfabética.</caption>
            <thead>
              <tr>
                <th scope="col">Empresa</th>
                <th scope="col" className={table.hideSmall}>
                  Setor
                </th>
                <th scope="col" className={table.hideSmall}>
                  Cidade
                </th>
                <th scope="col" className={table.numeric}>
                  Pessoas
                </th>
                <th scope="col" className={table.numeric}>
                  Em aberto
                </th>
              </tr>
            </thead>
            <tbody>
              {isPending &&
                Array.from({ length: 6 }, (_, index) => (
                  <tr key={index} className={table.loadingRow} aria-hidden>
                    <td colSpan={5}>
                      <span className={table.skeleton} style={{ width: `${35 + ((index * 23) % 50)}%` }} />
                    </td>
                  </tr>
                ))}
              {data?.items.map((company) => (
                <tr key={company.id} onClick={() => set({ id: company.id })}>
                  <td>
                    <div className={table.primaryCell}>
                      <span className={styles.monogram} aria-hidden>
                        {company.name[0]}
                      </span>
                      <div>
                        <button
                          type="button"
                          className={table.rowButton}
                          onClick={(event) => {
                            event.stopPropagation();
                            set({ id: company.id });
                          }}
                        >
                          {company.name}
                        </button>
                        {company.domain && <span className={table.sub}>{company.domain}</span>}
                      </div>
                    </div>
                  </td>
                  <td className={`${table.secondary} ${table.hideSmall}`}>{company.industry ?? "—"}</td>
                  <td className={`${table.secondary} ${table.hideSmall}`}>{company.city ?? "—"}</td>
                  <td className={table.numeric}>{company.contact_count}</td>
                  <td className={table.numeric}>
                    <span className={styles.openValue}>
                      {formatMoney(company.open_deal_value)}
                      <span
                        className={styles.bar}
                        style={{ width: `${(company.open_deal_value / maxOpen) * 100}%` }}
                        aria-hidden
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isError && (
          <EmptyState
            title="Não foi possível carregar as empresas"
            action={<Button onClick={() => refetch()}>Tentar de novo</Button>}
          />
        )}

        {data?.total === 0 && (
          <EmptyState
            title={q || industry ? "Nenhuma empresa com esses filtros" : "Nenhuma empresa ainda"}
            action={
              q || industry ? (
                <Button
                  onClick={() => {
                    setSearch("");
                    set({ q: null, setor: null });
                  }}
                >
                  Limpar filtros
                </Button>
              ) : (
                <Button variant="primary" onClick={() => set({ novo: 1 })}>
                  Adicionar a primeira empresa
                </Button>
              )
            }
          />
        )}
      </div>

      {openCompany && openId === openCompany.id && (
        <CompanyDrawer key={openCompany.id} company={openCompany} onClose={() => set({ id: null })} />
      )}

      <Dialog
        open={creating}
        onClose={() => set({ novo: null })}
        title="Nova empresa"
        footer={
          <>
            <Button variant="ghost" onClick={() => set({ novo: null })}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="new-company" loading={save.isPending}>
              Adicionar empresa
            </Button>
          </>
        }
      >
        <CompanyForm
          id="new-company"
          onError={(message) => toast(message, "error")}
          onSubmit={(input) =>
            save.mutateAsync({ input }).then((company) => {
              toast("Empresa adicionada");
              set({ novo: null, id: company.id });
            })
          }
        />
      </Dialog>
    </>
  );
}
