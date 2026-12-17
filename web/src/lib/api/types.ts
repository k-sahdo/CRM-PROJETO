export const STAGES = ["lead", "qualified", "proposal", "negotiation", "won", "lost"] as const;

export type Stage = (typeof STAGES)[number];

export const CONTACT_STATUSES = ["lead", "customer", "inactive"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface Page<T> {
  items: T[];
  total: number;
}

export interface CompanyRef {
  id: number;
  name: string;
}

export interface Company {
  id: number;
  name: string;
  domain: string | null;
  industry: string | null;
  size: string | null;
  city: string | null;
  created_at: string;
  contact_count: number;
  open_deal_value: number;
}

export interface Contact {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  status: ContactStatus;
  company_id: number | null;
  company: CompanyRef | null;
  created_at: string;
}

export interface Deal {
  id: number;
  title: string;
  value: number;
  stage: Stage;
  position: number;
  expected_close: string | null;
  notes: string | null;
  company_id: number | null;
  contact_id: number | null;
  company: CompanyRef | null;
  contact: { id: number; first_name: string; last_name: string } | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  stages: { stage: Stage; count: number; value: number }[];
  open_value: number;
  won_value: number;
  win_rate: number;
  contacts: number;
  companies: number;
  closing_soon: Deal[];
}

export type CompanyInput = Pick<Company, "name" | "domain" | "industry" | "size" | "city">;

export type ContactInput = Pick<
  Contact,
  "first_name" | "last_name" | "email" | "phone" | "job_title" | "status" | "company_id"
>;

export type DealInput = Pick<
  Deal,
  "title" | "value" | "stage" | "expected_close" | "notes" | "company_id" | "contact_id"
>;

export type ContactSort = "name" | "-name" | "created" | "-created";

export interface ContactFilters {
  q?: string;
  status?: ContactStatus;
  company_id?: number;
  sort?: ContactSort;
  limit?: number;
  offset?: number;
}

export interface CompanyFilters {
  q?: string;
  industry?: string;
  limit?: number;
  offset?: number;
}

export interface DealFilters {
  q?: string;
  stage?: Stage[];
  company_id?: number;
  contact_id?: number;
  min_value?: number;
  max_value?: number;
}

/** Both the HTTP client and the in-browser demo implement this. */
export interface CrmApi {
  dashboard(): Promise<DashboardSummary>;

  listCompanies(filters?: CompanyFilters): Promise<Page<Company>>;
  listIndustries(): Promise<string[]>;
  getCompany(id: number): Promise<Company>;
  createCompany(input: CompanyInput): Promise<Company>;
  updateCompany(id: number, input: Partial<CompanyInput>): Promise<Company>;
  deleteCompany(id: number): Promise<void>;

  listContacts(filters?: ContactFilters): Promise<Page<Contact>>;
  getContact(id: number): Promise<Contact>;
  createContact(input: ContactInput): Promise<Contact>;
  updateContact(id: number, input: Partial<ContactInput>): Promise<Contact>;
  deleteContact(id: number): Promise<void>;

  listDeals(filters?: DealFilters): Promise<Page<Deal>>;
  getDeal(id: number): Promise<Deal>;
  createDeal(input: DealInput): Promise<Deal>;
  updateDeal(id: number, input: Partial<DealInput>): Promise<Deal>;
  moveDeal(id: number, stage: Stage, position: number): Promise<Deal>;
  deleteDeal(id: number): Promise<void>;
}
