import type { QueryClient } from "@tanstack/react-query";
import authAxios from "../../../lib/axios";
import type {
  ApiError,
  CancelOrderPayload,
  DeliverOrderPayload,
  OrderFilters,
  OrderPayload,
} from "../types/Orders";

// Filters (page state) -> query params. Empty values are left out, not sent as "".
const toQueryParams = (f: OrderFilters) => {
  const params: Record<string, string | number | boolean> = {
    page: f.page,
    limit: f.limit,
  };
  if (f.search?.trim()) params.search = f.search.trim();
  if (f.status) params.status = f.status;
  if (f.unassigned) params.unassigned = true;
  else if (f.assignedToId) params.assignedToId = f.assignedToId;
  if (f.routeId) params.routeId = f.routeId;
  if (f.needsAction) params.needsAction = true;
  if (f.dateFrom) params.dateFrom = f.dateFrom;
  if (f.dateTo) params.dateTo = f.dateTo;
  return params;
};

export const getDeliveryOrdersApi = (filters: OrderFilters) =>
  authAxios.get("/delivery-orders", { params: toQueryParams(filters) });

export const getDeliveryStatsApi = () => authAxios.get("/delivery-orders/stats");

// Delivery boys + products. With a customer, products carry that customer's own rates.
export const getDeliveryOptionsApi = (customerId?: string) =>
  authAxios.get("/delivery-orders/options", {
    params: customerId ? { customerId } : {},
  });

export const createDeliveryOrderApi = (data: OrderPayload) =>
  authAxios.post("/delivery-orders", data);

export const updateDeliveryOrderApi = (id: string, data: Partial<OrderPayload>) =>
  authAxios.patch(`/delivery-orders/${id}`, data);

export const assignDeliveryOrderApi = (id: string, assignedToId: string | null) =>
  authAxios.patch(`/delivery-orders/${id}/assign`, { assignedToId });

// Creates the bill: stock goes down, the customer's balance goes up.
export const deliverDeliveryOrderApi = (id: string, data: DeliverOrderPayload) =>
  authAxios.post(`/delivery-orders/${id}/deliver`, data);

export const cancelDeliveryOrderApi = (id: string, data: CancelOrderPayload) =>
  authAxios.post(`/delivery-orders/${id}/cancel`, data);

// ─── React Query helpers ─────────────────────────────────────────────────────────────────────────

export const DELIVERY_KEYS = {
  orders: ["delivery-orders"] as const,
  stats: ["delivery-stats"] as const,
  options: ["delivery-options"] as const,
};

/** Refresh the delivery list + cards after any change. */
export const refreshDelivery = (qc: QueryClient) => {
  qc.invalidateQueries({ queryKey: DELIVERY_KEYS.orders });
  qc.invalidateQueries({ queryKey: DELIVERY_KEYS.stats });
  // Pending orders hold stock, so booking / editing / cancelling changes what is available
  qc.invalidateQueries({ queryKey: DELIVERY_KEYS.options });
  qc.invalidateQueries({
    predicate: (q) => {
      const key = String(q.queryKey[0] ?? "");
      return key.startsWith("inventory") || key === "billing-pos-products";
    },
  });
};

/** After a delivery is billed: stock, bills and customer balances changed too. */
export const refreshAfterBilling = (qc: QueryClient) => {
  refreshDelivery(qc);
  qc.invalidateQueries({ queryKey: DELIVERY_KEYS.options }); // stock numbers in the form
  qc.invalidateQueries({
    predicate: (q) => {
      const key = String(q.queryKey[0] ?? "");
      return (
        key.startsWith("inventory") ||
        key.startsWith("billing") ||
        key.startsWith("customer") ||
        key.startsWith("dashboard")
      );
    },
  });
};

/** Nest sends validation errors as an array of strings: show the first one. */
export const apiErrorMessage = (err: unknown, fallback: string): string => {
  const m = (err as ApiError | undefined)?.message;
  if (Array.isArray(m)) return m[0] ?? fallback;
  return m || fallback;
};
