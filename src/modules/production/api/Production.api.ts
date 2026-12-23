import type { QueryClient } from "@tanstack/react-query";
import authAxios from "../../../lib/axios";
import type {
  BatchFilters,
  BatchInput,
  Paged,
  ProductionBatch,
  ProductionOverview,
  QualityCheck,
  QualityCheckInput,
} from "../types/Production";

// Filters (page state) -> query params. Empty values are left out, not sent as "".
const toQueryParams = (f: Partial<BatchFilters>) => {
  const params: Record<string, string | number> = {};
  if (f.search?.trim()) params.search = f.search.trim();
  if (f.status) params.status = f.status;
  if (f.shift) params.shift = f.shift;
  return params;
};

// ─── Overview ────────────────────────────────────────────────────────────────

export const getOverviewApi = () =>
  authAxios.get<ProductionOverview>("/production/overview").then((r) => r.data);

// ─── Batches ─────────────────────────────────────────────────────────────────

export const getBatchesApi = (f: BatchFilters) =>
  authAxios
    .get<Paged<ProductionBatch>>("/production/batches", {
      params: {
        ...toQueryParams(f),
        ...(f.sortBy ? { sortBy: f.sortBy, sortOrder: f.sortOrder } : {}),
        page: f.page,
        limit: f.limit,
      },
    })
    .then((r) => r.data);

/** Finished batches for the quality check form: every one still waiting, then the latest others. */
export const getCheckableBatchesApi = async (): Promise<ProductionBatch[]> => {
  const finished = (params: object) =>
    authAxios
      .get<Paged<ProductionBatch>>("/production/batches", {
        params: { status: "completed", limit: 100, ...params },
      })
      .then((r) => r.data.data);
  const [waiting, latest] = await Promise.all([finished({ quality: "pending" }), finished({})]);
  return [...waiting, ...latest.filter((b) => b.quality !== "pending")];
};

export const getNextBatchNoApi = () =>
  authAxios.get<{ batchNo: string }>("/production/batches/next-number").then((r) => r.data.batchNo);

/** CSV of every batch that matches the filters, not just the page on screen. */
export const exportBatchesApi = (f: Partial<BatchFilters>) =>
  authAxios
    .get<Blob>("/production/batches/export", { params: toQueryParams(f), responseType: "blob" })
    .then((r) => r.data);

export const createBatchApi = (data: BatchInput) =>
  authAxios.post<ProductionBatch>("/production/batches", data).then((r) => r.data);

export const updateBatchApi = (id: string, data: BatchInput) =>
  authAxios.patch<ProductionBatch>(`/production/batches/${id}`, data).then((r) => r.data);

// Results not entered yet are filled in from the target by the server.
export const completeBatchApi = (id: string) =>
  authAxios.post<ProductionBatch>(`/production/batches/${id}/complete`, {}).then((r) => r.data);

export const haltBatchApi = (id: string, reason: string) =>
  authAxios.post<ProductionBatch>(`/production/batches/${id}/halt`, { reason }).then((r) => r.data);

export const resumeBatchApi = (id: string) =>
  authAxios.post<ProductionBatch>(`/production/batches/${id}/resume`, {}).then((r) => r.data);

export const deleteBatchApi = (id: string) => authAxios.delete(`/production/batches/${id}`);

// ─── Quality checks ──────────────────────────────────────────────────────────

export const getQualityChecksApi = (params: { page?: number; limit?: number; batchNo?: string }) =>
  authAxios
    .get<Paged<QualityCheck>>("/production/quality-checks", { params })
    .then((r) => r.data);

export const createQualityCheckApi = (data: QualityCheckInput) =>
  authAxios.post<QualityCheck>("/production/quality-checks", data).then((r) => r.data);

export const updateQualityCheckApi = (id: string, data: QualityCheckInput) =>
  authAxios.patch<QualityCheck>(`/production/quality-checks/${id}`, data).then((r) => r.data);

export const deleteQualityCheckApi = (id: string) =>
  authAxios.delete(`/production/quality-checks/${id}`);

// ─── React Query helpers ─────────────────────────────────────────────────────

export const PRODUCTION_KEYS = {
  all: ["production"] as const,
  overview: ["production", "overview"] as const,
  batches: ["production", "batches"] as const,
  checks: ["production", "checks"] as const,
};

/** Batches, checks and totals all depend on each other, so refresh them together. */
export const refreshProduction = (qc: QueryClient) =>
  qc.invalidateQueries({ queryKey: PRODUCTION_KEYS.all });
