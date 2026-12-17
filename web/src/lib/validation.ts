import { z } from "zod";
import { CONTACT_STATUSES, STAGES } from "./api/types";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .transform((value) => value || null);

const optionalId = z.string().transform((value) => (value ? Number(value) : null));

export const contactSchema = z.object({
  first_name: z.string().trim().min(1, "Informe o nome.").max(60),
  last_name: z.string().trim().min(1, "Informe o sobrenome.").max(60),
  email: z.string().trim().min(1, "Informe o e-mail.").pipe(z.email("Este e-mail não parece válido.")),
  phone: z
    .string()
    .trim()
    .refine((value) => !value || value.replace(/\D/g, "").length >= 10, {
      message: "Inclua o DDD e o número completo.",
    })
    .transform((value) => value || null),
  job_title: optionalText(80),
  status: z.enum(CONTACT_STATUSES),
  company_id: optionalId,
});

export const companySchema = z.object({
  name: z.string().trim().min(1, "Informe o nome da empresa.").max(120),
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .refine((value) => !value || /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(value), {
      message: "Use só o domínio, como empresa.com.br.",
    })
    .transform((value) => value || null),
  industry: optionalText(80),
  size: z.string().transform((value) => value || null),
  city: optionalText(80),
});

export const dealSchema = z.object({
  title: z.string().trim().min(2, "Dê um nome com pelo menos 2 letras.").max(140),
  value: z
    .string()
    .trim()
    .min(1, "Informe o valor.")
    .transform((value) => Number(value.replace(/\./g, "").replace(",", ".")))
    .pipe(
      z
        .number({ error: "Use só números, como 12.500 ou 12500,50." })
        .min(0, "O valor não pode ser negativo.")
        .max(9_999_999_999, "Valor alto demais."),
    ),
  stage: z.enum(STAGES),
  expected_close: z.string().transform((value) => value || null),
  notes: z
    .string()
    .trim()
    .transform((value) => value || null),
  company_id: optionalId,
  contact_id: optionalId,
});

export type ContactFormValues = z.input<typeof contactSchema>;
export type CompanyFormValues = z.input<typeof companySchema>;
export type DealFormValues = z.input<typeof dealSchema>;
