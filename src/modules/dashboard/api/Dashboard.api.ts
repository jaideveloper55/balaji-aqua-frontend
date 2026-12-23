import authAxios from "../../../lib/axios";
import type { DashboardSummaryFilters } from "../types/Dashboard";

export const getDashboardSummaryApi = (filters?: DashboardSummaryFilters) =>
  authAxios.get("/dashboard/summary", { params: filters });

export interface SalesTrendPoint {
  from: string;
  to: string;
  billed: number;
  collected: number;
  invoices: number;
}

export interface SalesTrendResponse {
  groupBy: "day" | "week" | "month";
  from: string;
  to: string;
  points: SalesTrendPoint[];
}

export const getSalesTrendApi = (params: {
  dateFrom: string;
  dateTo: string;
  groupBy: "day" | "week" | "month";
}) => authAxios.get<SalesTrendResponse>("/dashboard/sales-trend", { params });
