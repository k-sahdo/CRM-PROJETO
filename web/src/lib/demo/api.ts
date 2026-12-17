import { ApiError } from "../api/errors";
import type { Company, Contact, CrmApi, Deal, DealInput, Page, Stage } from "../api/types";
import { STAGES } from "../api/types";
import { loadState, saveState, type DemoState } from "./store";

const OPEN: Stage[] = ["lead", "qualified", "proposal", "negotiation"];

/** A little latency so loading states are visible, like on a real network. */
const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const matches = (query: string | undefined, ...fields: (string | null | undefined)[]) =>
  !query || fields.some((field) => field && normalize(field).includes(normalize(query.trim())));

const paginate = <T>(items: T[], limit = 50, offset = 0): Page<T> => ({
  items: items.slice(offset, offset + limit),
  total: items.length,
});

export function createDemoApi(): CrmApi {
  let state: DemoState | null = null;
  const db = () => (state ??= loadState());
  const commit = () => saveState(db());
  const nextId = () => db().nextId++;
  const now = () => new Date().toISOString();

  function findOr404<T extends { id: number }>(rows: T[], id: number, label: string): T {
    const row = rows.find((item) => item.id === id);
    if (!row) throw new ApiError(404, `${label} não encontrado.`);
    return row;
  }

  function companyRef(id: number | null) {
    const company = id === null ? undefined : db().companies.find((c) => c.id === id);
    return company ? { id: company.id, name: company.name } : null;
  }

  function toCompany(row: DemoState["companies"][number]): Company {
    const { contacts, deals } = db();
    return {
      ...row,
      contact_count: contacts.filter((c) => c.company_id === row.id).length,
      open_deal_value: deals
        .filter((d) => d.company_id === row.id && OPEN.includes(d.stage))
        .reduce((sum, d) => sum + d.value, 0),
    };
  }

  function toContact(row: DemoState["contacts"][number]): Contact {
    return { ...row, company: companyRef(row.company_id) };
  }

  function toDeal(row: DemoState["deals"][number]): Deal {
    const contact = db().contacts.find((c) => c.id === row.contact_id);
    return {
      ...row,
      company: companyRef(row.company_id),
      contact: contact
        ? { id: contact.id, first_name: contact.first_name, last_name: contact.last_name }
        : null,
    };
  }

  function assertUniqueEmail(email: string, ignoreId?: number) {
    const taken = db().contacts.some(
      (c) => c.id !== ignoreId && c.email.toLowerCase() === email.toLowerCase(),
    );
    if (taken) {
      throw new ApiError(409, "Já existe um contato com este e-mail.", {
        email: "Este e-mail já está cadastrado.",
      });
    }
  }

  function column(stage: Stage, except?: number) {
    return db()
      .deals.filter((d) => d.stage === stage && d.id !== except)
      .sort((a, b) => a.position - b.position);
  }

  function placeDeal(deal: DemoState["deals"][number], stage: Stage, position: number) {
    const source = column(deal.stage, deal.id);
    source.forEach((d, index) => (d.position = index));

    const target = column(stage, deal.id);
    const index = Math.min(Math.max(position, 0), target.length);
    target.splice(index, 0, deal);
    target.forEach((d, i) => (d.position = i));
    deal.stage = stage;
    deal.updated_at = now();
  }

  return {
    async dashboard() {
      await delay();
      const { deals, contacts, companies } = db();
      const stages = STAGES.map((stage) => {
        const inStage = deals.filter((d) => d.stage === stage);
        return { stage, count: inStage.length, value: inStage.reduce((s, d) => s + d.value, 0) };
      });
      const won = stages.find((s) => s.stage === "won")!;
      const lost = stages.find((s) => s.stage === "lost")!;
      const closed = won.count + lost.count;

      const today = new Date().toISOString().slice(0, 10);
      const limit = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);

      return {
        stages,
        open_value: stages.filter((s) => OPEN.includes(s.stage)).reduce((s, x) => s + x.value, 0),
        won_value: won.value,
        win_rate: closed ? Math.round((won.count / closed) * 1000) / 1000 : 0,
        contacts: contacts.length,
        companies: companies.length,
        closing_soon: deals
          .filter(
            (d) =>
              OPEN.includes(d.stage) &&
              d.expected_close &&
              d.expected_close >= today &&
              d.expected_close <= limit,
          )
          .sort((a, b) => a.expected_close!.localeCompare(b.expected_close!))
          .slice(0, 6)
          .map(toDeal),
      };
    },

    // Companies ---------------------------------------------------------

    async listCompanies({ q, industry, limit, offset } = {}) {
      await delay();
      const rows = db()
        .companies.filter((c) => matches(q, c.name, c.domain, c.city))
        .filter((c) => !industry || c.industry === industry)
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
      return paginate(rows.map(toCompany), limit, offset);
    },

    async listIndustries() {
      await delay(80);
      const all = db()
        .companies.map((c) => c.industry)
        .filter(Boolean) as string[];
      return [...new Set(all)].sort((a, b) => a.localeCompare(b, "pt-BR"));
    },

    async getCompany(id) {
      await delay();
      return toCompany(findOr404(db().companies, id, "Empresa"));
    },

    async createCompany(input) {
      await delay();
      const row = { ...input, id: nextId(), created_at: now() };
      db().companies.push(row);
      commit();
      return toCompany(row);
    },

    async updateCompany(id, input) {
      await delay();
      const row = findOr404(db().companies, id, "Empresa");
      Object.assign(row, input);
      commit();
      return toCompany(row);
    },

    async deleteCompany(id) {
      await delay();
      const data = db();
      findOr404(data.companies, id, "Empresa");
      data.companies = data.companies.filter((c) => c.id !== id);
      data.contacts.forEach((c) => c.company_id === id && (c.company_id = null));
      data.deals.forEach((d) => d.company_id === id && (d.company_id = null));
      commit();
    },

    // Contacts ----------------------------------------------------------

    async listContacts({ q, status, company_id, sort = "name", limit, offset } = {}) {
      await delay();
      const rows = db()
        .contacts.map(toContact)
        .filter((c) => matches(q, `${c.first_name} ${c.last_name}`, c.email, c.company?.name))
        .filter((c) => !status || c.status === status)
        .filter((c) => !company_id || c.company_id === company_id);

      const byName = (a: Contact, b: Contact) =>
        `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`, "pt-BR");
      const byCreated = (a: Contact, b: Contact) => a.created_at.localeCompare(b.created_at) || a.id - b.id;
      const sorters = {
        name: byName,
        "-name": (a: Contact, b: Contact) => byName(b, a),
        created: byCreated,
        "-created": (a: Contact, b: Contact) => byCreated(b, a),
      };
      return paginate(rows.sort(sorters[sort]), limit, offset);
    },

    async getContact(id) {
      await delay();
      return toContact(findOr404(db().contacts, id, "Contato"));
    },

    async createContact(input) {
      await delay();
      assertUniqueEmail(input.email);
      const row = { ...input, id: nextId(), created_at: now() };
      db().contacts.push(row);
      commit();
      return toContact(row);
    },

    async updateContact(id, input) {
      await delay();
      const row = findOr404(db().contacts, id, "Contato");
      if (input.email) assertUniqueEmail(input.email, id);
      Object.assign(row, input);
      commit();
      return toContact(row);
    },

    async deleteContact(id) {
      await delay();
      const data = db();
      findOr404(data.contacts, id, "Contato");
      data.contacts = data.contacts.filter((c) => c.id !== id);
      data.deals.forEach((d) => d.contact_id === id && (d.contact_id = null));
      commit();
    },

    // Deals -------------------------------------------------------------

    async listDeals({ q, stage, company_id, contact_id, min_value, max_value } = {}) {
      await delay();
      const rows = db()
        .deals.map(toDeal)
        .filter((d) => matches(q, d.title, d.company?.name))
        .filter((d) => !stage?.length || stage.includes(d.stage))
        .filter((d) => !company_id || d.company_id === company_id)
        .filter((d) => !contact_id || d.contact_id === contact_id)
        .filter((d) => min_value === undefined || d.value >= min_value)
        .filter((d) => max_value === undefined || d.value <= max_value)
        .sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || a.position - b.position);
      return { items: rows, total: rows.length };
    },

    async getDeal(id) {
      await delay();
      return toDeal(findOr404(db().deals, id, "Negócio"));
    },

    async createDeal(input: DealInput) {
      await delay();
      const row = {
        ...input,
        id: nextId(),
        position: column(input.stage).length,
        created_at: now(),
        updated_at: now(),
      };
      db().deals.push(row);
      commit();
      return toDeal(row);
    },

    async updateDeal(id, { stage, ...input }) {
      await delay();
      const row = findOr404(db().deals, id, "Negócio");
      Object.assign(row, input, { updated_at: now() });
      if (stage && stage !== row.stage) placeDeal(row, stage, column(stage).length);
      commit();
      return toDeal(row);
    },

    async moveDeal(id, stage, position) {
      await delay(120);
      const row = findOr404(db().deals, id, "Negócio");
      placeDeal(row, stage, position);
      commit();
      return toDeal(row);
    },

    async deleteDeal(id) {
      await delay();
      const data = db();
      const row = findOr404(data.deals, id, "Negócio");
      data.deals = data.deals.filter((d) => d.id !== id);
      column(row.stage).forEach((d, index) => (d.position = index));
      commit();
    },
  };
}
