"use client";

import { ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Company } from "@/lib/api";
import { formatMoney, formatMoneyShort, fullName } from "@/lib/format";
import { useContacts, useDeals, useDeleteCompany, useSaveCompany } from "@/lib/queries";
import { StageTag, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDelete } from "@/components/ui/ConfirmDelete";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { CompanyForm } from "./CompanyForm";
import styles from "@/components/ui/Details.module.css";

export function CompanyDrawer({ company, onClose }: { company: Company; onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  const save = useSaveCompany();
  const remove = useDeleteCompany();
  const toast = useToast();
  const { data: contacts } = useContacts({ company_id: company.id, limit: 50 });
  const { data: deals } = useDeals({ company_id: company.id });

  return (
    <Dialog
      open
      variant="sheet"
      onClose={onClose}
      title={editing ? `Editar ${company.name}` : company.name}
      description={editing ? undefined : [company.industry, company.city].filter(Boolean).join(", ")}
      footer={
        editing ? (
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="edit-company" loading={save.isPending}>
              Salvar alterações
            </Button>
          </>
        ) : (
          <div className={styles.footerRow}>
            <ConfirmDelete
              what={company.name}
              loading={remove.isPending}
              onConfirm={() =>
                remove.mutate(company.id, {
                  onSuccess: () => {
                    toast("Empresa excluída");
                    onClose();
                  },
                })
              }
            />
            <Button onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Editar
            </Button>
          </div>
        )
      }
    >
      {editing ? (
        <CompanyForm
          id="edit-company"
          company={company}
          onError={(message) => toast(message, "error")}
          onSubmit={(input) =>
            save.mutateAsync({ id: company.id, input }).then(() => {
              toast("Alterações salvas");
              setEditing(false);
            })
          }
        />
      ) : (
        <div className={styles.stack}>
          <dl className={styles.list}>
            <div>
              <dt>Em aberto</dt>
              <dd className="tabular">{formatMoney(company.open_deal_value)}</dd>
            </div>
            <div>
              <dt>Site</dt>
              <dd>
                {company.domain ? (
                  <a
                    href={`https://${company.domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.link}
                  >
                    {company.domain}
                    <ExternalLink aria-hidden />
                    <span className="visually-hidden">(abre em nova aba)</span>
                  </a>
                ) : (
                  "Não informado"
                )}
              </dd>
            </div>
            <div>
              <dt>Funcionários</dt>
              <dd>{company.size ?? "Não informado"}</dd>
            </div>
          </dl>

          <section aria-labelledby="company-contacts">
            <h3 id="company-contacts" className={styles.sectionTitle}>
              Pessoas
            </h3>
            {contacts?.items.length ? (
              <ul className={styles.rows}>
                {contacts.items.map((contact) => (
                  <li key={contact.id}>
                    <Link href={`/contatos?id=${contact.id}`}>{fullName(contact)}</Link>
                    <span className={styles.muted}>{contact.job_title}</span>
                    <StatusBadge status={contact.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.muted}>Nenhuma pessoa cadastrada nesta empresa.</p>
            )}
          </section>

          <section aria-labelledby="company-deals">
            <h3 id="company-deals" className={styles.sectionTitle}>
              Negócios
            </h3>
            {deals?.items.length ? (
              <ul className={styles.rows}>
                {deals.items.map((deal) => (
                  <li key={deal.id}>
                    <Link href={`/pipeline?id=${deal.id}`}>{deal.title}</Link>
                    <StageTag stage={deal.stage} />
                    <span className="tabular">{formatMoneyShort(deal.value)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.muted}>Nenhum negócio com esta empresa ainda.</p>
            )}
          </section>
        </div>
      )}
    </Dialog>
  );
}
