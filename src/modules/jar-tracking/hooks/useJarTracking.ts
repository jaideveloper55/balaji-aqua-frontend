import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorNotification, successNotification } from "../../../components/common/Notification";
import { apiErrorMessage } from "../../delivery/api/Delivery.api";
import {
  JAR_KEYS,
  createJarEntriesApi,
  deleteJarEntryApi,
  getCustomerJarEntriesApi,
  getJarCustomersApi,
  getJarHistoryApi,
  getJarOverviewApi,
  refreshJars,
  setJarLimitApi,
} from "../api/JarTracking.api";
import type { JarEntry, JarHistoryFilters } from "../types/JarTracking";

const STALE_MS = 1000 * 30;

/** Waits until typing stops, so search doesn't call the API on every key. */
const useDebounced = (value: string, ms = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
};

// ─── Reading ─────────────────────────────────────────────────────────────────

export const useJarOverview = () =>
  useQuery({ queryKey: JAR_KEYS.overview, queryFn: getJarOverviewApi, staleTime: STALE_MS });

export const useJarCustomers = () =>
  useQuery({ queryKey: JAR_KEYS.customers, queryFn: getJarCustomersApi, staleTime: STALE_MS });

export const useCustomerJarEntries = (customerId: string) =>
  useQuery({
    queryKey: JAR_KEYS.customerEntries(customerId),
    queryFn: () => getCustomerJarEntriesApi(customerId),
    staleTime: STALE_MS,
  });

export const useJarHistory = (filters: JarHistoryFilters, enabled: boolean) => {
  const query = { ...filters, search: useDebounced(filters.search) };
  return useQuery({
    queryKey: [...JAR_KEYS.history, query],
    queryFn: () => getJarHistoryApi(query),
    placeholderData: keepPreviousData, // keep the old rows while the next page loads
    staleTime: STALE_MS,
    enabled,
  });
};

// ─── Changing ────────────────────────────────────────────────────────────────

export const useJarActions = () => {
  const qc = useQueryClient();
  const done = (title: string, text: string) => {
    successNotification(title, text);
    return refreshJars(qc);
  };

  // No error message here: the form shows it next to the field
  const saveEntries = useMutation({
    mutationFn: createJarEntriesApi,
    onSuccess: () => done("Jars recorded", "Jar counts are updated"),
  });

  const deleteEntry = useMutation({
    mutationFn: (entry: JarEntry) => deleteJarEntryApi(entry.id),
    onSuccess: () => done("Entry deleted", "Jar counts are updated"),
    onError: (err) =>
      errorNotification("Can't delete this entry", apiErrorMessage(err, "Please try again")),
  });

  const setLimit = useMutation({
    mutationFn: ({ id, limit }: { id: string; limit: number | null }) => setJarLimitApi(id, limit),
    onSuccess: (_, { limit }) =>
      done("Limit saved", limit ? `They should hold ${limit} jars at most` : "No limit for this customer"),
    onError: (err) =>
      errorNotification("Could not save the limit", apiErrorMessage(err, "Please try again")),
  });

  return { saveEntries, deleteEntry, setLimit };
};
