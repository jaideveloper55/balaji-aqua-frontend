import authAxios from "../../../lib/axios";
import type { EntryType, LedgerResponse } from "../types/Customer";

export interface CreateLedgerEntryRequest {
  entryDate: string;
  entryType: EntryType;
  referenceNo?: string;
  description?: string;
  debitAmount?: number;
  creditAmount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
}

export interface LedgerQuery {
  startDate?: string;
  endDate?: string;
  entryType?: EntryType;
  page?: number;
  limit?: number;
}

// GET /customers/:id/ledger
export const getLedgerApi = (customerId: string, query: LedgerQuery = {}) => {
  return authAxios.get(`/customers/${customerId}/ledger`, { params: query });
};

const LEDGER_BATCH = 500;

/** Every entry that matches, so totals never miss the older ones. */
export const getFullLedgerApi = async (
  customerId: string,
  query: Omit<LedgerQuery, "page" | "limit"> = {}
): Promise<LedgerResponse> => {
  const entries = new Map<string, LedgerResponse["data"][number]>();
  for (let page = 1; ; page++) {
    const { data } = await getLedgerApi(customerId, {
      ...query,
      page,
      limit: LEDGER_BATCH,
    });
    const batch = data as LedgerResponse;
    batch.data.forEach((entry) => entries.set(entry.id, entry));
    if (batch.data.length < LEDGER_BATCH) {
      return { ...batch, data: [...entries.values()] };
    }
  }
};

// POST /customers/:id/ledger
export const createLedgerEntryApi = (
  customerId: string,
  data: CreateLedgerEntryRequest
) => {
  return authAxios.post(`/customers/${customerId}/ledger`, data);
};

// GET /customers/:id/ledger/export
export const exportLedgerApi = (
  customerId: string,
  query: LedgerQuery = {}
) => {
  return authAxios.get(`/customers/${customerId}/ledger/export`, {
    params: query,
    responseType: "blob",
  });
};
