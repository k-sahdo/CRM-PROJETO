"use client";

import Link from "next/link";
import type { DashboardSummary } from "@/lib/api";
import { describeDue, formatMoney, formatMoneyShort, formatToday, plural, splitDay } from "@/lib/format";
import { OPEN_STAGES, STAGE_LABEL } from "@/lib/labels";
import { useDashboard } from "@/lib/queries";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import styles from "./Dashboard.module.css";

export function Dashboard() {
  const { data, isError, refetch } = useDashboard();

  if (isError) {
    return (
      <EmptyState
        title="Não foi possível carregar o painel"
        action={<Button onClick={() => refetch()}>Tentar de novo</Button>}
      >
        Verifique sua conexão ou se a API está rodando.
      </EmptyState>
    );
  }

  if (!data) return <div className={styles.placeholder} role="status" aria-label="Carregando painel" />;

  const openCount = data.stages.filter((s) => OPEN_STAGES.includes(s.stage)).reduce((n, s) => n + s.count, 0);

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.date}>{formatToday()}</p>
        <h1 className={styles.headline}>
          <span className="tabular">{formatMoneyShort(data.open_value)}</span> em aberto no pipeline
        </h1>
        <p className={styles.lede}>
          {plural(openCount, "negócio em andamento", "negócios em andamento")}
          {data.closing_soon.length > 0 &&
            `, ${plural(data.closing_soon.length, "fecha", "fecham")} nos próximos 30 dias`}
          .
        </p>
      </header>

      <PipelineRibbon summary={data} />

      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby="closing-title">
          <div className={styles.panelHeader}>
            <h2 id="closing-title">Fecham em breve</h2>
            <Link href="/pipeline" className={styles.more}>
              Ver pipeline
            </Link>
          </div>
          {data.closing_soon.length ? (
            <ol className={styles.closing}>
              {data.closing_soon.map((deal) => (
                <li key={deal.id}>
                  <time dateTime={deal.expected_close!} className={styles.day}>
                    <span>{splitDay(deal.expected_close!).day}</span>
                    {splitDay(deal.expected_close!).month}
                  </time>
                  <div className={styles.closingBody}>
                    <Link href={`/pipeline?id=${deal.id}`} className={styles.closingTitle}>
                      {deal.title}
                    </Link>
                    <span className={styles.closingMeta}>
                      {deal.company?.name ?? "Sem empresa"}, {STAGE_LABEL[deal.stage].toLowerCase()}
                    </span>
                  </div>
                  <div className={styles.closingValue}>
                    <span className="tabular">{formatMoney(deal.value)}</span>
                    <span className={styles.closingMeta}>{describeDue(deal.expected_close!)}</span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.muted}>Nenhum negócio com fechamento previsto para os próximos 30 dias.</p>
          )}
        </section>

        <section className={styles.panel} aria-labelledby="results-title">
          <div className={styles.panelHeader}>
            <h2 id="results-title">Resultado</h2>
          </div>
          <dl className={styles.results}>
            <div>
              <dt>Ganho até agora</dt>
              <dd className="tabular">{formatMoney(data.won_value)}</dd>
            </div>
            <div>
              <dt>Taxa de ganho</dt>
              <dd className="tabular">
                {Math.round(data.win_rate * 100)}%
                <WinRate rate={data.win_rate} />
              </dd>
            </div>
            <div>
              <dt>Base</dt>
              <dd>
                <Link href="/contatos">{plural(data.contacts, "contato", "contatos")}</Link> em{" "}
                <Link href="/empresas">{plural(data.companies, "empresa", "empresas")}</Link>
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

/**
 * The signature piece of the page: the open pipeline as one strip, each
 * stage as wide as the money sitting in it.
 */
function PipelineRibbon({ summary }: { summary: DashboardSummary }) {
  const open = summary.stages.filter((stage) => OPEN_STAGES.includes(stage.stage));
  const total = open.reduce((sum, stage) => sum + stage.value, 0) || 1;

  return (
    <section className={styles.ribbonSection} aria-labelledby="ribbon-title">
      <h2 id="ribbon-title" className="visually-hidden">
        Valor por etapa
      </h2>
      <ol className={styles.ribbon}>
        {open.map((stage, index) => {
          const share = stage.value / total;
          return (
            <li
              key={stage.stage}
              style={
                {
                  flexGrow: Math.max(share, 0.08),
                  "--stage-color": `var(--stage-${stage.stage})`,
                  "--delay": `${index * 90}ms`,
                } as React.CSSProperties
              }
            >
              <Link href={`/pipeline#etapa-${stage.stage}`} className={styles.segment}>
                <span className={styles.bar} aria-hidden />
                <span className={styles.stageName}>{STAGE_LABEL[stage.stage]}</span>
                <span className={`${styles.stageValue} tabular`}>{formatMoneyShort(stage.value)}</span>
                <span className={styles.stageCount}>
                  {plural(stage.count, "negócio", "negócios")}, {Math.round(share * 100)}%
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function WinRate({ rate }: { rate: number }) {
  return (
    <span className={styles.rate} aria-hidden>
      <span style={{ width: `${rate * 100}%` }} />
    </span>
  );
}
