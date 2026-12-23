import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Customer, CustomerMode } from "../types/billing";
import type { BillDateOption } from "../hooks/useBillDate";

/** Held bills older than this are dropped the next time the store loads. */
export const HELD_BILL_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** Keeps the list short enough to scan at the counter. */
export const MAX_HELD_BILLS = 20;

export interface HeldBillItem {
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  /** A rate the cashier typed: sent back as-is on resume. */
  isCustomPrice: boolean;
}

export interface HeldBill {
  id: string;
  /** `${userId}:${companyId}`: each cashier only sees their own holds. */
  ownerKey: string;
  heldAt: string;
  customer: Customer | null;
  customerMode: CustomerMode;
  walkInName: string;
  walkInPhone: string;
  notes: string;
  billDateOption: BillDateOption;
  billDate: string;
  settings: {
    customerId: string | null;
    invoiceType: "SALE" | "WALK_IN";
    walkInName?: string;
    walkInPhone?: string;
    gstEnabled: boolean;
    gstRate?: number;
    discount: number;
  };
  items: HeldBillItem[];
  itemCount: number;
  totalAmount: number;
}

interface HeldBillsState {
  bills: HeldBill[];
  hold: (bill: HeldBill) => void;
  remove: (id: string) => void;
  prune: () => void;
}

const isFresh = (bill: HeldBill) =>
  Date.now() - new Date(bill.heldAt).getTime() < HELD_BILL_MAX_AGE_MS;

export const useHeldBillsStore = create<HeldBillsState>()(
  persist(
    (set) => ({
      bills: [],
      hold: (bill) => set((s) => ({ bills: [bill, ...s.bills] })),
      remove: (id) => set((s) => ({ bills: s.bills.filter((b) => b.id !== id) })),
      prune: () => set((s) => ({ bills: s.bills.filter(isFresh) })),
    }),
    {
      name: "balaji-aqua-held-bills",
      version: 1,
      partialize: (s) => ({ bills: s.bills }),
      onRehydrateStorage: () => (state) => state?.prune(),
    },
  ),
);

export const heldBillOwnerKey = (userId?: string | null, companyId?: string | null) =>
  `${userId ?? "anon"}:${companyId ?? "none"}`;
