"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { STAGES, type Deal, type DealInput, type Stage } from "@/lib/api";
import { applyServerErrors } from "@/lib/errors";
import { fullName } from "@/lib/format";
import { STAGE_LABEL } from "@/lib/labels";
import { useCompanyOptions, useContacts } from "@/lib/queries";
import { dealSchema, type DealFormValues } from "@/lib/validation";
import { Field } from "@/components/ui/Field";
import { Input, Select, Textarea } from "@/components/ui/controls";
import form from "@/components/ui/Form.module.css";

interface DealFormProps {
  id: string;
  deal?: Deal;
  defaultStage?: Stage;
  onSubmit: (input: DealInput) => Promise<unknown>;
  onError: (message: string) => void;
}

const toInputValue = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export function DealForm({ id, deal, defaultStage = "lead", onSubmit, onError }: DealFormProps) {
  const { data: companies = [] } = useCompanyOptions();
  const { data: contacts } = useContacts({ limit: 200 });
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<DealFormValues, unknown, DealInput>({
    resolver: zodResolver(dealSchema),
    mode: "onTouched",
    defaultValues: {
      title: deal?.title ?? "",
      value: deal ? toInputValue(deal.value) : "",
      stage: deal?.stage ?? defaultStage,
      expected_close: deal?.expected_close ?? "",
      notes: deal?.notes ?? "",
      company_id: String(deal?.company_id ?? ""),
      contact_id: String(deal?.contact_id ?? ""),
    },
  });

  // Once a company is picked, only its people are offered as the contact.
  const companyId = Number(useWatch({ control, name: "company_id" })) || null;
  const people = (contacts?.items ?? []).filter((c) => !companyId || c.company_id === companyId);

  const submit = handleSubmit(async (input) => {
    try {
      await onSubmit(input);
    } catch (error) {
      onError(applyServerErrors(error, setError));
    }
  });

  const company = register("company_id");

  return (
    <form id={id} className={form.form} onSubmit={submit} noValidate>
      <Field label="Nome do negócio" required error={errors.title?.message} className={form.full}>
        {(props) => <Input {...props} {...register("title")} placeholder="Ex.: Loja virtual" />}
      </Field>
      <Field label="Valor (R$)" required error={errors.value?.message}>
        {(props) => <Input {...props} {...register("value")} inputMode="decimal" placeholder="12.500" />}
      </Field>
      <Field label="Etapa" required error={errors.stage?.message}>
        {(props) => (
          <Select {...props} {...register("stage")}>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABEL[stage]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Empresa" error={errors.company_id?.message}>
        {(props) => (
          <Select
            {...props}
            {...company}
            onChange={(event) => {
              company.onChange(event);
              const contact = contacts?.items.find((c) => String(c.id) === getValues("contact_id"));
              if (contact && event.target.value && String(contact.company_id) !== event.target.value) {
                setValue("contact_id", "");
              }
            }}
          >
            <option value="">Sem empresa</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Contato" error={errors.contact_id?.message}>
        {(props) => (
          <Select {...props} {...register("contact_id")}>
            <option value="">Ninguém ainda</option>
            {people.map((c) => (
              <option key={c.id} value={c.id}>
                {fullName(c)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Previsão de fechamento" error={errors.expected_close?.message} className={form.full}>
        {(props) => <Input {...props} {...register("expected_close")} type="date" />}
      </Field>
      <Field label="Anotações" error={errors.notes?.message} className={form.full}>
        {(props) => <Textarea {...props} {...register("notes")} rows={4} />}
      </Field>
    </form>
  );
}
