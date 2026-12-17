"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { Company, CompanyInput } from "@/lib/api";
import { applyServerErrors } from "@/lib/errors";
import { COMPANY_SIZES } from "@/lib/labels";
import { useIndustries } from "@/lib/queries";
import { companySchema, type CompanyFormValues } from "@/lib/validation";
import { Field } from "@/components/ui/Field";
import { Input, Select } from "@/components/ui/controls";
import form from "@/components/ui/Form.module.css";

interface CompanyFormProps {
  id: string;
  company?: Company;
  onSubmit: (input: CompanyInput) => Promise<unknown>;
  onError: (message: string) => void;
}

export function CompanyForm({ id, company, onSubmit, onError }: CompanyFormProps) {
  const { data: industries = [] } = useIndustries();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CompanyFormValues, unknown, CompanyInput>({
    resolver: zodResolver(companySchema),
    mode: "onTouched",
    defaultValues: {
      name: company?.name ?? "",
      domain: company?.domain ?? "",
      industry: company?.industry ?? "",
      size: company?.size ?? "",
      city: company?.city ?? "",
    },
  });

  const submit = handleSubmit(async (input) => {
    try {
      await onSubmit(input);
    } catch (error) {
      onError(applyServerErrors(error, setError));
    }
  });

  return (
    <form id={id} className={form.form} onSubmit={submit} noValidate>
      <Field label="Nome da empresa" required error={errors.name?.message} className={form.full}>
        {(props) => <Input {...props} {...register("name")} autoComplete="organization" />}
      </Field>
      <Field label="Site" hint="Só o domínio, sem https://" error={errors.domain?.message}>
        {(props) => <Input {...props} {...register("domain")} placeholder="empresa.com.br" inputMode="url" />}
      </Field>
      <Field label="Cidade" error={errors.city?.message}>
        {(props) => <Input {...props} {...register("city")} autoComplete="address-level2" />}
      </Field>
      <Field label="Setor" hint="Escolha um da lista ou digite um novo" error={errors.industry?.message}>
        {(props) => (
          <>
            <Input {...props} {...register("industry")} list="industries" />
            <datalist id="industries">
              {industries.map((industry) => (
                <option key={industry} value={industry} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <Field label="Número de funcionários" error={errors.size?.message}>
        {(props) => (
          <Select {...props} {...register("size")}>
            <option value="">Não sei</option>
            {COMPANY_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </form>
  );
}
