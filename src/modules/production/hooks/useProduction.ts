import { useEffect, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { errorNotification, successNotification } from "../../../components/common/Notification";
import { apiErrorMessage } from "../../delivery/api/Delivery.api";
import {
  PRODUCTION_KEYS,
  completeBatchApi,
  createBatchApi,
  createQualityCheckApi,
  deleteBatchApi,
  deleteQualityCheckApi,
  getBatchesApi,
  getOverviewApi,
  getQualityChecksApi,
  haltBatchApi,
  refreshProduction,
  resumeBatchApi,
  updateBatchApi,
  updateQualityCheckApi,
} from "../api/Production.api";
import type {
  BatchFilters,
  BatchInput,
  ProductionBatch,
  QualityCheck,
  QualityCheckInput,
} from "../types/Production";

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

/** Stat cards, cost split and trend. */
export const useProductionOverview = () =>
  useQuery({
    queryKey: PRODUCTION_KEYS.overview,
    queryFn: getOverviewApi,
    staleTime: STALE_MS,
  });

export const useBatches = (filters: BatchFilters, enabled: boolean) => {
  const query = { ...filters, search: useDebounced(filters.search) };
  return useQuery({
    queryKey: [...PRODUCTION_KEYS.batches, query],
    queryFn: () => getBatchesApi(query),
    placeholderData: keepPreviousData, // keep the old rows while the next page loads
    staleTime: STALE_MS,
    enabled,
  });
};

export const useQualityChecks = (page: number, limit: number, enabled: boolean) =>
  useQuery({
    queryKey: [...PRODUCTION_KEYS.checks, { page, limit }],
    queryFn: () => getQualityChecksApi({ page, limit }),
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
    enabled,
  });

/** What a batch's quality falls back to if this check is deleted. Undefined while loading. */
export const useQualityWithout = (check: QualityCheck | null) =>
  useQuery({
    queryKey: [...PRODUCTION_KEYS.checks, "without", check?.id],
    // Newest first, so the latest other check is always within the first two
    queryFn: async () => {
      const { data } = await getQualityChecksApi({ batchNo: check!.batchNo, limit: 2 });
      return data.find((q) => q.id !== check!.id)?.result ?? "pending";
    },
    enabled: !!check,
  }).data;

// ─── Changing ────────────────────────────────────────────────────────────────

/** Every write: refreshes the page's data, and says what happened. */
export const useProductionActions = () => {
  const qc = useQueryClient();

  const onError = (title: string) => (err: unknown) =>
    errorNotification(title, apiErrorMessage(err, "Please try again"));
  const done = (title: string, text: string) => {
    successNotification(title, text);
    refreshProduction(qc);
  };

  const saveBatch = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: BatchInput }) =>
      id ? updateBatchApi(id, input) : createBatchApi(input),
    onSuccess: (b, { id }) =>
      id
        ? done("Batch updated", `${b.batchNo} has been saved`)
        : done("Batch started", `${b.batchNo} · ${b.targetUnits} × ${b.product}`),
    onError: onError("Could not save the batch"),
  });

  const completeBatch = useMutation({
    mutationFn: (b: ProductionBatch) => completeBatchApi(b.id),
    onSuccess: (b) => done("Batch completed", `${b.batchNo} is ready for its quality check`),
    onError: onError("Could not complete the batch"),
  });

  const haltBatch = useMutation({
    mutationFn: ({ batch, reason }: { batch: ProductionBatch; reason: string }) =>
      haltBatchApi(batch.id, reason),
    onSuccess: (b) => done("Batch halted", `${b.batchNo} · ${b.haltReason}`),
    onError: onError("Could not halt the batch"),
  });

  const resumeBatch = useMutation({
    mutationFn: (b: ProductionBatch) => resumeBatchApi(b.id),
    onSuccess: (b) => done("Batch resumed", `${b.batchNo} is running again`),
    onError: onError("Could not resume the batch"),
  });

  const deleteBatch = useMutation({
    mutationFn: (b: ProductionBatch) => deleteBatchApi(b.id),
    onSuccess: (_, b) => done("Batch deleted", `${b.batchNo} has been removed`),
    onError: onError("Could not delete the batch"),
  });

  const saveCheck = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: QualityCheckInput }) =>
      id ? updateQualityCheckApi(id, input) : createQualityCheckApi(input),
    onSuccess: (q, { id }) =>
      done(
        id ? "Quality check updated" : "Quality check saved",
        `${q.batchNo} ${q.result === "pass" ? "passed" : "failed"}`,
      ),
    onError: onError("Could not save the quality check"),
  });

  const deleteCheck = useMutation({
    mutationFn: (q: QualityCheck) => deleteQualityCheckApi(q.id),
    onSuccess: (_, q) => done("Quality check deleted", `${q.batchNo} check has been removed`),
    onError: onError("Could not delete the quality check"),
  });

  return {
    saveBatch,
    completeBatch,
    haltBatch,
    resumeBatch,
    deleteBatch,
    saveCheck,
    deleteCheck,
  };
};
