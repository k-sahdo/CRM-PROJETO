import seed from "./seed-data.json";
import type { Company, Contact, Deal, Stage } from "../api/types";

/**
 * Raw rows as the database would keep them. Relations are resolved when
 * reading, the same way the API does with joins.
 */
export type CompanyRow = Omit<Company, "contact_count" | "open_deal_value">;
export type ContactRow = Omit<Contact, "company">;
export type DealRow = Omit<Deal, "company" | "contact">;

export interface DemoState {
  companies: CompanyRow[];
  contacts: ContactRow[];
  deals: DealRow[];
  nextId: number;
}

const STORAGE_KEY = "rumo:demo-data:v1";

function isoDaysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function buildSeed(): DemoState {
  const now = new Date().toISOString();
  let id = 1;

  const companies: CompanyRow[] = seed.companies.map((company) => ({
    id: id++,
    created_at: now,
    ...company,
  }));

  const contacts: ContactRow[] = seed.contacts.map(({ company, status, ...contact }) => ({
    id: id++,
    created_at: now,
    ...contact,
    status: status as Contact["status"],
    company_id: company === null ? null : companies[company].id,
  }));

  const positions: Partial<Record<Stage, number>> = {};
  const deals: DealRow[] = seed.deals.map((deal) => {
    const stage = deal.stage as Stage;
    const position = positions[stage] ?? 0;
    positions[stage] = position + 1;
    return {
      id: id++,
      title: deal.title,
      value: deal.value,
      stage,
      position,
      notes: "notes" in deal ? (deal.notes ?? null) : null,
      expected_close: isoDaysFromNow(deal.close_in_days),
      company_id: deal.company === null ? null : companies[deal.company].id,
      contact_id: deal.contact === null ? null : contacts[deal.contact].id,
      created_at: now,
      updated_at: now,
    };
  });

  return { companies, contacts, deals, nextId: id };
}

export function loadState(): DemoState {
  if (typeof window === "undefined") return buildSeed();
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved) as DemoState;
    } catch {
      // Corrupted data: fall through and start fresh.
    }
  }
  const state = buildSeed();
  saveState(state);
  return state;
}

export function saveState(state: DemoState) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

export function resetState(): DemoState {
  const state = buildSeed();
  saveState(state);
  return state;
}
