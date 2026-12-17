"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  type CompanyFilters,
  type CompanyInput,
  type ContactFilters,
  type ContactInput,
  type Deal,
  type DealFilters,
  type DealInput,
  type Page,
  type Stage,
} from "./api";

export const keys = {
  dashboard: ["dashboard"] as const,
  companies: (filters?: CompanyFilters) => ["companies", filters ?? {}] as const,
  company: (id: number) => ["company", id] as const,
  industries: ["industries"] as const,
  contacts: (filters?: ContactFilters) => ["contacts", filters ?? {}] as const,
  contact: (id: number) => ["contact", id] as const,
  deals: (filters?: DealFilters) => ["deals", filters ?? {}] as const,
};

// Any write can change totals shown elsewhere, so we refresh broadly.
// The data set is small and the queries are cheap.
function useInvalidateAll() {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: () => api.dashboard() });

export const useCompanies = (filters: CompanyFilters = {}) =>
  useQuery({
    queryKey: keys.companies(filters),
    queryFn: () => api.listCompanies(filters),
    placeholderData: keepPreviousData,
  });

export const useCompany = (id: number | null) =>
  useQuery({
    queryKey: keys.company(id ?? 0),
    queryFn: () => api.getCompany(id!),
    enabled: id !== null,
  });

export const useIndustries = () =>
  useQuery({ queryKey: keys.industries, queryFn: () => api.listIndustries() });

/** Every company, for select inputs. */
export const useCompanyOptions = () =>
  useQuery({
    queryKey: keys.companies({ limit: 200 }),
    queryFn: () => api.listCompanies({ limit: 200 }),
    select: (page) => page.items.map(({ id, name }) => ({ id, name })),
  });

export const useContacts = (filters: ContactFilters = {}) =>
  useQuery({
    queryKey: keys.contacts(filters),
    queryFn: () => api.listContacts(filters),
    placeholderData: keepPreviousData,
  });

export const useContact = (id: number | null) =>
  useQuery({
    queryKey: keys.contact(id ?? 0),
    queryFn: () => api.getContact(id!),
    enabled: id !== null,
  });

export const useDeals = (filters: DealFilters = {}) =>
  useQuery({
    queryKey: keys.deals(filters),
    queryFn: () => api.listDeals(filters),
    placeholderData: keepPreviousData,
  });

export const useDeal = (id: number | null) =>
  useQuery({
    queryKey: ["deal", id ?? 0],
    queryFn: () => api.getDeal(id!),
    enabled: id !== null,
  });

export function useSaveCompany() {
  const refresh = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: CompanyInput }) =>
      id ? api.updateCompany(id, input) : api.createCompany(input),
    onSuccess: refresh,
  });
}

export function useDeleteCompany() {
  const refresh = useInvalidateAll();
  return useMutation({ mutationFn: (id: number) => api.deleteCompany(id), onSuccess: refresh });
}

export function useSaveContact() {
  const refresh = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: ContactInput }) =>
      id ? api.updateContact(id, input) : api.createContact(input),
    onSuccess: refresh,
  });
}

export function useDeleteContact() {
  const refresh = useInvalidateAll();
  return useMutation({ mutationFn: (id: number) => api.deleteContact(id), onSuccess: refresh });
}

export function useSaveDeal() {
  const refresh = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: DealInput }) =>
      id ? api.updateDeal(id, input) : api.createDeal(input),
    onSuccess: refresh,
  });
}

export function useDeleteDeal() {
  const refresh = useInvalidateAll();
  return useMutation({ mutationFn: (id: number) => api.deleteDeal(id), onSuccess: refresh });
}

/**
 * Moves a card on the board. The cache is written before the request goes
 * out, so the card stays where it was dropped; if the server refuses, the
 * previous order comes back.
 */
export function useMoveDeal(filters: DealFilters) {
  const client = useQueryClient();
  const key = keys.deals(filters);
  const mutation = useMutation({
    mutationFn: ({ id, stage, position }: { id: number; stage: Stage; position: number }) =>
      api.moveDeal(id, stage, position),
    onSettled: () => client.invalidateQueries(),
  });

  function move(id: number, stage: Stage, position: number, onError?: () => void) {
    const previous = client.getQueryData<Page<Deal>>(key);
    if (previous) {
      client.setQueryData(key, { ...previous, items: reorder(previous.items, id, stage, position) });
    }
    mutation.mutate(
      { id, stage, position },
      {
        onError: () => {
          if (previous) client.setQueryData(key, previous);
          onError?.();
        },
      },
    );
  }

  return { move, isPending: mutation.isPending };
}

const byPosition = (a: Deal, b: Deal) => a.position - b.position;

/** Same rules as the API: take the card out, insert it, renumber both columns. */
export function reorder(deals: Deal[], id: number, stage: Stage, position: number): Deal[] {
  const moving = deals.find((deal) => deal.id === id);
  if (!moving) return deals;

  const others = deals.filter((deal) => deal.id !== id);
  const target = others.filter((deal) => deal.stage === stage).sort(byPosition);
  target.splice(Math.min(Math.max(position, 0), target.length), 0, { ...moving, stage });
  const source =
    moving.stage === stage ? [] : others.filter((deal) => deal.stage === moving.stage).sort(byPosition);

  const updated = new Map<number, Deal>();
  target.forEach((deal, index) => updated.set(deal.id, { ...deal, position: index }));
  source.forEach((deal, index) => updated.set(deal.id, { ...deal, position: index }));

  return [...others, moving].map((deal) => updated.get(deal.id) ?? deal);
}
