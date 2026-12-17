import type { ContactStatus, Stage } from "./api/types";

export const STAGE_LABEL: Record<Stage, string> = {
  lead: "Novo lead",
  qualified: "Qualificado",
  proposal: "Proposta enviada",
  negotiation: "Em negociação",
  won: "Ganho",
  lost: "Perdido",
};

export const OPEN_STAGES: Stage[] = ["lead", "qualified", "proposal", "negotiation"];

export const STATUS_LABEL: Record<ContactStatus, string> = {
  lead: "Lead",
  customer: "Cliente",
  inactive: "Inativo",
};

export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];
