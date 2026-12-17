"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { DealFilters, Stage } from "@/lib/api";
import { formatMoneyShort, plural } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import { OPEN_STAGES, STAGE_LABEL } from "@/lib/labels";
import { useCompanyOptions, useDeal, useDeals, useMoveDeal, useSaveDeal } from "@/lib/queries";
import { useSearchState } from "@/lib/useSearchState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchField } from "@/components/ui/SearchField";
import { useToast } from "@/components/ui/Toast";
import toolbar from "@/components/layout/Toolbar.module.css";
import { DealDrawer } from "./DealDrawer";
import { DealForm } from "./DealForm";
import { PipelineBoard } from "./PipelineBoard";
import styles from "./PipelineView.module.css";

const VALUE_RANGES = [
  { value: "", label: "Qualquer valor" },
  { value: "0-10000", label: "Até R$ 10 mil" },
  { value: "10000-50000", label: "R$ 10 mil a 50 mil" },
  { value: "50000-", label: "Acima de R$ 50 mil" },
];

export function PipelineView() {
  const { get, set } = useSearchState();
  const toast = useToast();
  const save = useSaveDeal();

  const [search, setSearch] = useState(get("q"));
  const q = useDebouncedValue(search, 300);
  const companyId = Number(get("empresa")) || undefined;
  const range = get("valor");
  const openId = Number(get("id")) || null;
  const newStage = get("novo") as Stage | "";

  useEffect(() => {
    if (q !== get("q")) set({ q });
  }, [q, get, set]);

  const [min, max] = range.split("-");
  const filters: DealFilters = {
    q: q || undefined,
    company_id: companyId,
    min_value: min ? Number(min) : undefined,
    max_value: max ? Number(max) : undefined,
  };

  const { data, isPending, isError, refetch } = useDeals(filters);
  const { data: companies = [] } = useCompanyOptions();
  const { move } = useMoveDeal(filters);

  const deals = data?.items ?? [];
  const open = deals.filter((deal) => OPEN_STAGES.includes(deal.stage));
  const openValue = open.reduce((sum, deal) => sum + deal.value, 0);
  // A deal opened from a link may be hidden by the filters, so fetch it on its own.
  const { data: fetchedDeal } = useDeal(openId && !deals.some((d) => d.id === openId) ? openId : null);
  const openDeal =
    deals.find((deal) => deal.id === openId) ?? (fetchedDeal?.id === openId ? fetchedDeal : undefined);
  const filtered = Boolean(q || companyId || range);

  return (
    <>
      <PageHeader
        title="Pipeline"
        summary={
          data
            ? `${formatMoneyShort(openValue)} em aberto, ${plural(open.length, "negócio", "negócios")}`
            : " "
        }
        actions={
          <Button variant="primary" onClick={() => set({ novo: "lead" })}>
            <Plus aria-hidden />
            Novo negócio
          </Button>
        }
      />

      <div className={toolbar.toolbar}>
        <SearchField
          label="Buscar negócios"
          placeholder="Negócio ou empresa"
          value={search}
          onChange={setSearch}
        />
        <label className="visually-hidden" htmlFor="company-filter">
          Filtrar por empresa
        </label>
        <Select
          id="company-filter"
          className={styles.filter}
          value={companyId ?? ""}
          onChange={(event) => set({ empresa: event.target.value })}
        >
          <option value="">Todas as empresas</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </Select>
        <label className="visually-hidden" htmlFor="value-filter">
          Filtrar por valor
        </label>
        <Select
          id="value-filter"
          className={styles.filter}
          value={range}
          onChange={(event) => set({ valor: event.target.value })}
        >
          {VALUE_RANGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              set({ q: null, empresa: null, valor: null });
            }}
          >
            Limpar filtros
          </Button>
        )}
      </div>

      {isPending && <div className={styles.loading} aria-label="Carregando pipeline" role="status" />}

      {isError && (
        <EmptyState
          title="Não foi possível carregar o pipeline"
          action={<Button onClick={() => refetch()}>Tentar de novo</Button>}
        >
          Verifique sua conexão ou se a API está rodando.
        </EmptyState>
      )}

      {data && (
        <PipelineBoard
          deals={deals}
          onOpen={(id) => set({ id })}
          onCreate={(stage) => set({ novo: stage })}
          onMove={(id, stage, position) =>
            move(id, stage, position, () =>
              toast("Não foi possível mover o negócio. A ordem anterior voltou.", "error"),
            )
          }
        />
      )}

      {openDeal && <DealDrawer key={openDeal.id} deal={openDeal} onClose={() => set({ id: null })} />}

      <Dialog
        open={Boolean(newStage)}
        onClose={() => set({ novo: null })}
        title="Novo negócio"
        description={newStage ? `Vai entrar na coluna ${STAGE_LABEL[newStage]}.` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => set({ novo: null })}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="new-deal" loading={save.isPending}>
              Adicionar negócio
            </Button>
          </>
        }
      >
        {newStage && (
          <DealForm
            id="new-deal"
            defaultStage={newStage}
            onError={(message) => toast(message, "error")}
            onSubmit={(input) =>
              save.mutateAsync({ input }).then(() => {
                toast("Negócio adicionado ao pipeline");
                set({ novo: null });
              })
            }
          />
        )}
      </Dialog>
    </>
  );
}
