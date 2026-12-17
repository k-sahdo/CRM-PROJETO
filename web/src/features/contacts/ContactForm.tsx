"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { Contact, ContactInput } from "@/lib/api";
import { maskPhone } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/labels";
import { useCompanyOptions } from "@/lib/queries";
import { contactSchema, type ContactFormValues } from "@/lib/validation";
import { applyServerErrors } from "@/lib/errors";
import { Field } from "@/components/ui/Field";
import { Input, Select } from "@/components/ui/controls";
import { CONTACT_STATUSES } from "@/lib/api";
import form from "@/components/ui/Form.module.css";

interface ContactFormProps {
  id: string;
  contact?: Contact;
  defaultCompanyId?: number;
  onSubmit: (input: ContactInput) => Promise<unknown>;
  onError: (message: string) => void;
}

export function ContactForm({ id, contact, defaultCompanyId, onSubmit, onError }: ContactFormProps) {
  const { data: companies = [] } = useCompanyOptions();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ContactFormValues, unknown, ContactInput>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: {
      first_name: contact?.first_name ?? "",
      last_name: contact?.last_name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      job_title: contact?.job_title ?? "",
      status: contact?.status ?? "lead",
      company_id: String(contact?.company_id ?? defaultCompanyId ?? ""),
    },
  });

  const submit = handleSubmit(async (input) => {
    try {
      await onSubmit(input);
    } catch (error) {
      onError(applyServerErrors(error, setError));
    }
  });

  const phone = register("phone");

  return (
    <form id={id} className={form.form} onSubmit={submit} noValidate>
      <Field label="Nome" required error={errors.first_name?.message}>
        {(props) => <Input {...props} {...register("first_name")} autoComplete="given-name" />}
      </Field>
      <Field label="Sobrenome" required error={errors.last_name?.message}>
        {(props) => <Input {...props} {...register("last_name")} autoComplete="family-name" />}
      </Field>
      <Field label="E-mail" required error={errors.email?.message} className={form.full}>
        {(props) => (
          <Input {...props} {...register("email")} type="email" autoComplete="email" inputMode="email" />
        )}
      </Field>
      <Field label="Telefone" error={errors.phone?.message}>
        {(props) => (
          <Input
            {...props}
            {...phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 98765-4321"
            onChange={(event) => {
              event.target.value = maskPhone(event.target.value);
              phone.onChange(event);
            }}
          />
        )}
      </Field>
      <Field label="Cargo" error={errors.job_title?.message}>
        {(props) => <Input {...props} {...register("job_title")} autoComplete="organization-title" />}
      </Field>
      <Field label="Empresa" error={errors.company_id?.message}>
        {(props) => (
          <Select {...props} {...register("company_id")}>
            <option value="">Sem empresa</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Status" required error={errors.status?.message}>
        {(props) => (
          <Select {...props} {...register("status")}>
            {CONTACT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABEL[status]}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </form>
  );
}
