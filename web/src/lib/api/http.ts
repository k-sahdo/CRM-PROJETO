import { ApiError } from "./errors";
import type { CrmApi, Page } from "./types";

type Query = Record<string, string | number | (string | number)[] | undefined>;

function toSearch(query: Query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "") continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      params.append(key, String(item));
    }
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

interface ValidationIssue {
  loc: (string | number)[];
  msg: string;
}

async function parseError(response: Response): Promise<ApiError> {
  const body = await response.json().catch(() => null);
  const detail = body?.detail;

  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    for (const issue of detail as ValidationIssue[]) {
      const field = issue.loc.at(-1);
      if (typeof field === "string") fields[field] = issue.msg;
    }
    return new ApiError(response.status, "Alguns campos precisam de ajuste.", fields);
  }
  if (response.status === 409) {
    return new ApiError(409, "Já existe um contato com este e-mail.", {
      email: "Este e-mail já está cadastrado.",
    });
  }
  return new ApiError(response.status, typeof detail === "string" ? detail : response.statusText);
}

export function createHttpApi(baseUrl: string): CrmApi {
  async function request<T>(path: string, init?: RequestInit & { query?: Query }): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}${toSearch(init?.query)}`, {
        ...init,
        headers: { "Content-Type": "application/json", ...init?.headers },
      });
    } catch {
      throw new ApiError(0, "Não foi possível falar com o servidor. Verifique se a API está rodando.");
    }
    if (!response.ok) throw await parseError(response);
    return response.status === 204 ? (undefined as T) : response.json();
  }

  const send = <T>(method: string, path: string, body?: unknown) =>
    request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

  return {
    dashboard: () => request("/dashboard"),

    listCompanies: (filters) => request<Page<never>>("/companies", { query: { ...filters } }),
    listIndustries: () => request("/companies/industries"),
    getCompany: (id) => request(`/companies/${id}`),
    createCompany: (input) => send("POST", "/companies", input),
    updateCompany: (id, input) => send("PATCH", `/companies/${id}`, input),
    deleteCompany: (id) => send("DELETE", `/companies/${id}`),

    listContacts: (filters) => request("/contacts", { query: { ...filters } }),
    getContact: (id) => request(`/contacts/${id}`),
    createContact: (input) => send("POST", "/contacts", input),
    updateContact: (id, input) => send("PATCH", `/contacts/${id}`, input),
    deleteContact: (id) => send("DELETE", `/contacts/${id}`),

    listDeals: (filters) => request("/deals", { query: { ...filters } }),
    getDeal: (id) => request(`/deals/${id}`),
    createDeal: (input) => send("POST", "/deals", input),
    updateDeal: (id, input) => send("PATCH", `/deals/${id}`, input),
    moveDeal: (id, stage, position) => send("POST", `/deals/${id}/move`, { stage, position }),
    deleteDeal: (id) => send("DELETE", `/deals/${id}`),
  };
}
