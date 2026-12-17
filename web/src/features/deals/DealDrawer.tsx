"use client";

import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Deal } from "@/lib/api";
import { describeDue, formatDay, formatMoney, fullName } from "@/lib/format";
import { OPEN_STAGES } from "@/lib/labels";
import { useDeleteDeal, useSaveDeal } from "@/lib/queries";
import { StageTag } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDelete } from "@/components/ui/ConfirmDelete";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { DealForm } from "./DealForm";
import styles from "@/components/ui/Details.module.css";
import own from "./DealDrawer.module.css";

export function DealDrawer({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  const save = useSaveDeal();
  const remove = useDeleteDeal();
  const toast = useToast();

  return (
    <Dialog
      open
      variant="sheet"
      onClose={onClose}
      title={editing ? "Editar negócio" : deal.title}
      description={editing ? undefined : deal.company?.name}
      footer={
        editing ? (
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="edit-deal" loading={save.isPending}>
              Salvar alterações
            </Button>
          </>
        ) : (
          <div className={styles.footerRow}>
            <ConfirmDelete
              what="este negócio"
              loading={remove.isPending}
              onConfirm={() =>
                remove.mutate(deal.id, {
                  onSuccess: () => {
                    toast("Negócio excluído");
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
        <DealForm
          id="edit-deal"
          deal={deal}
          onError={(message) => toast(message, "error")}
          onSubmit={(input) =>
            save.mutateAsync({ id: deal.id, input }).then(() => {
              toast("Alterações salvas");
              setEditing(false);
            })
          }
        />
      ) : (
        <div className={styles.stack}>
          <div className={own.headline}>
            <p className={`${own.value} tabular`}>{formatMoney(deal.value)}</p>
            <StageTag stage={deal.stage} />
          </div>

          <dl className={styles.list}>
            <div>
              <dt>Empresa</dt>
              <dd>
                {deal.company ? (
                  <Link className={styles.link} href={`/empresas?id=${deal.company.id}`}>
                    {deal.company.name}
                  </Link>
                ) : (
                  "Sem empresa"
                )}
              </dd>
            </div>
            <div>
              <dt>Contato</dt>
              <dd>
                {deal.contact ? (
                  <Link className={styles.link} href={`/contatos?id=${deal.contact.id}`}>
                    {fullName(deal.contact)}
                  </Link>
                ) : (
                  "Ninguém ainda"
                )}
              </dd>
            </div>
            <div>
              <dt>Fechamento</dt>
              <dd>
                {deal.expected_close
                  ? `${formatDay(deal.expected_close)}${
                      OPEN_STAGES.includes(deal.stage) ? ` (${describeDue(deal.expected_close)})` : ""
                    }`
                  : "Sem previsão"}
              </dd>
            </div>
          </dl>

          <section aria-labelledby="deal-notes">
            <h3 id="deal-notes" className={styles.sectionTitle}>
              Anotações
            </h3>
            {deal.notes ? (
              <p className={styles.notes}>{deal.notes}</p>
            ) : (
              <p className={styles.muted}>Nada anotado. Use “Editar” para registrar o que foi combinado.</p>
            )}
          </section>
        </div>
      )}
    </Dialog>
  );
}
