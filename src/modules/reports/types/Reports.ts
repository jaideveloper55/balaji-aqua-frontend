export type ReportPeriod = "today" | "7d" | "30d" | "90d" | "ytd" | "custom";

export type ReportTab =
  | "overview"
  | "sales"
  | "delivery"
  | "customers"
  | "financial";

/* ---------- Revenue ---------- */
export interface RevenueTrendPoint {
  date: string;
  revenue: number;
  orders: number;
  cost: number;
  profit: number;
}

/* ---------- Products ---------- */
export interface ProductSalesRow {
  product: string;
  category: string;
  unitsSold: number;
  revenue: number;
  growth: number;
}

/* ---------- Customers ---------- */
export interface TopCustomer {
  id: string;
  name: string;
  type: "Residential" | "Commercial";
  orders: number;
  revenue: number;
  outstanding: number;
  lastOrder: string;
}

/* ---------- Delivery (matches Delivery Management module) ---------- */
export interface DeliveryStat {
  status: "Delivered" | "In Transit" | "Pending" | "Failed";
  count: number;
  color: string;
}

/* ---------- Financial ---------- */
export interface FinancialBreakdown {
  category: string;
  type: "income" | "expense";
  amount: number;
  pct: number;
  color?: string;
}

/* ---------- KPIs ---------- */
export interface KPIData {
  current: number;
  prev: number;
}

export interface ReportsKPIs {
  revenue: KPIData;
  orders: KPIData;
  customers: KPIData;
  profit: KPIData;
  deliveries: KPIData;
}
