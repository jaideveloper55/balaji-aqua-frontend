import type { QueryClient } from "@tanstack/react-query";
import authAxios from "../../../lib/axios";
import type {
  CustomerJarEntry,
  CustomerJarRow,
  JarHistoryFilters,
  JarHistoryPage,
  JarOverview,
  NewJarEntry,
} from "../types/JarTracking";

// ─── Reading ─────────────────────────────────────────────────────────────────

/** Totals, 14-day chart and drivers. */
export const getJarOverviewApi = () =>
  authAxios.get<JarOverview>("/jar-tracking/overview").then((r) => r.data);

export const getJarCustomersApi = () =>
  authAxios.get<CustomerJarRow[]>("/jar-tracking/customers").then((r) => r.data);

export const getCustomerJarEntriesApi = (customerId: string) =>
  authAxios
    .get<CustomerJarEntry[]>(`/jar-tracking/customers/${customerId}/entries`)
    .then((r) => r.data);

/** Empty filters are left out, not sent as "". */
export const getJarHistoryApi = (f: JarHistoryFilters) =>
  authAxios
    .get<JarHistoryPage>("/jar-tracking/entries", {
      params: {
        search: f.search.trim() || undefined,
        type: f.type || undefined,
        dateFrom: f.dateFrom,
        dateTo: f.dateTo,
        page: f.page,
        limit: f.limit,
      },
    })
    .then((r) => r.data);

// ─── Changing ────────────────────────────────────────────────────────────────

/** Saves all the entries, or none of them. */
export const createJarEntriesApi = (entries: NewJarEntry[]) =>
  authAxios.post("/jar-tracking/entries", { entries });

export const deleteJarEntryApi = (id: string) => authAxios.delete(`/jar-tracking/entries/${id}`);

/** null removes the limit. */
export const setJarLimitApi = (customerId: string, jarLimit: number | null) =>
  authAxios.patch(`/jar-tracking/customers/${customerId}/limit`, { jarLimit });

// ─── React Query helpers ─────────────────────────────────────────────────────

export const JAR_KEYS = {
  all: ["jar-tracking"] as const,
  overview: ["jar-tracking", "overview"] as const,
  customers: ["jar-tracking", "customers"] as const,
  history: ["jar-tracking", "history"] as const,
  customerEntries: (id: string) => ["jar-tracking", "customer", id] as const,
};

/** One move changes the cards, the customer and the history, so refresh them together. */
export const refreshJars = (qc: QueryClient) => qc.invalidateQueries({ queryKey: JAR_KEYS.all });
