"use client";

import { Mail, Pencil, Phone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Contact } from "@/lib/api";
import { formatMoneyShort, fullName } from "@/lib/format";
import { useDeals, useDeleteContact, useSaveContact } from "@/lib/queries";
import { Avatar } from "@/components/ui/Avatar";
import { StageTag, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDelete } from "@/components/ui/ConfirmDelete";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { ContactForm } from "./ContactForm";
import styles from "@/components/ui/Details.module.css";

export function ContactDrawer({ contact, onClose }: { contact: Contact; onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  const save = useSaveContact();
  const remove = useDeleteContact();
  const toast = useToast();
  const { data: deals } = useDeals({ contact_id: contact.id });

  const name = fullName(contact);

  return (
    <Dialog
      open
      variant="sheet"
      onClose={onClose}
      title={editing ? `Editar ${contact.first_name}` : name}
      description={
        editing ? undefined : [contact.job_title, contact.company?.name].filter(Boolean).join(" em ")
      }
      footer={
        editing ? (
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="edit-contact" loading={save.isPending}>
              Salvar alterações
            </Button>
          </>
        ) : (
          <div className={styles.footerRow}>
            <ConfirmDelete
              what={name}
              loading={remove.isPending}
              onConfirm={() =>
                remove.mutate(contact.id, {
                  onSuccess: () => {
                    toast("Contato excluído");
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
        <ContactForm
          id="edit-contact"
          contact={contact}
          onError={(message) => toast(message, "error")}
          onSubmit={(input) =>
            save.mutateAsync({ id: contact.id, input }).then(() => {
              toast("Alterações salvas");
              setEditing(false);
            })
          }
        />
      ) : (
        <div className={styles.stack}>
          <div className={styles.identity}>
            <Avatar person={contact} size="lg" />
            <StatusBadge status={contact.status} />
          </div>

          <dl className={styles.list}>
            <div>
              <dt>E-mail</dt>
              <dd>
                <a href={`mailto:${contact.email}`} className={styles.link}>
                  <Mail aria-hidden />
                  {contact.email}
                </a>
              </dd>
            </div>
            <div>
              <dt>Telefone</dt>
              <dd>
                {contact.phone ? (
                  <a href={`tel:${contact.phone.replace(/\D/g, "")}`} className={styles.link}>
                    <Phone aria-hidden />
                    {contact.phone}
                  </a>
                ) : (
                  "Não informado"
                )}
              </dd>
            </div>
            <div>
              <dt>Empresa</dt>
              <dd>
                {contact.company ? (
                  <Link href={`/empresas?id=${contact.company.id}`} className={styles.link}>
                    {contact.company.name}
                  </Link>
                ) : (
                  "Sem empresa"
                )}
              </dd>
            </div>
          </dl>

          <section aria-labelledby="contact-deals">
            <h3 id="contact-deals" className={styles.sectionTitle}>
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
              <p className={styles.muted}>Nenhum negócio com esta pessoa ainda.</p>
            )}
          </section>
        </div>
      )}
    </Dialog>
  );
}
