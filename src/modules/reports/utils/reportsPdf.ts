import dayjs from "dayjs";
import {
  buildReportPdf,
  fmtMoney,
  fmtNumber,
  reportSection,
  type ReportOptions,
  type ReportSection,
} from "../../../lib/pdf/reportPdf";
import type {
  DeliveryStat,
  FinancialBreakdown,
  ProductSalesRow,
  ReportsKPIs,
  RevenueTrendPoint,
  TopCustomer,
} from "../types/Reports";

/**
 * Reports PDF — built on the shared report layout (src/lib/pdf/reportPdf.ts)
 * so it looks like every other export in the app: brand header, KPI cards,
 * one table per section with totals, page footer.
 *
 * Used by both Print (preview + print dialog) and Export → PDF.
 */

export type ReportSectionKey =
  | "kpis"
  | "revenue"
  | "products"
  | "customers"
  | "delivery"
  | "financial";

export interface ReportsPdfData {
  periodLabel: string;
  kpis: ReportsKPIs;
  revenueTrend: RevenueTrendPoint[];
  productSales: ProductSalesRow[];
  topCustomers: TopCustomer[];
  deliveryStats: DeliveryStat[];
  income: FinancialBreakdown[];
  expense: FinancialBreakdown[];
  /** Shown in the subtitle so a printout can't pass for live figures. */
  isSample?: boolean;
}

export const ALL_REPORT_SECTIONS: ReportSectionKey[] = [
  "kpis",
  "revenue",
  "products",
  "customers",
  "delivery",
  "financial",
];

const sum = <T,>(rows: T[], pick: (r: T) => number) =>
  rows.reduce((s, r) => s + pick(r), 0);

const pct = (part: number, whole: number) =>
  whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : "0%";

const change = (curr: number, prev: number) => {
  if (prev === 0) return curr > 0 ? "New" : "-";
  const c = ((curr - prev) / prev) * 100;
  return `${c >= 0 ? "+" : ""}${c.toFixed(1)}%`;
};

const shortDate = (iso: string) => dayjs(iso).format("D MMM YYYY");

type TrendRow = RevenueTrendPoint & { label: string };

/** Daily rows up to a month, weekly up to ~4 months, monthly beyond. */
const bucketTrend = (
  points: RevenueTrendPoint[]
): { rows: TrendRow[]; unit: "day" | "week" | "month" } => {
  const unit = points.length <= 31 ? "day" : points.length <= 120 ? "week" : "month";
  if (unit === "day") {
    return { unit, rows: points.map((p) => ({ ...p, label: shortDate(p.date) })) };
  }
  const groups = new Map<string, TrendRow>();
  for (const p of points) {
    const d = dayjs(p.date);
    const start = unit === "week" ? d.subtract((d.day() + 6) % 7, "day") : d.startOf("month");
    const key = start.format("YYYY-MM-DD");
    const label =
      unit === "week" ? `From ${start.format("D MMM")}` : start.format("MMM YYYY");
    const g = groups.get(key) ?? { date: key, label, revenue: 0, orders: 0, cost: 0, profit: 0 };
    g.revenue += p.revenue;
    g.orders += p.orders;
    g.cost += p.cost;
    g.profit += p.profit;
    groups.set(key, g);
  }
  return { unit, rows: [...groups.values()] };
};

type KpiRow = { metric: string; current: string; previous: string; change: string; up: boolean };

export function reportsPdfOptions(
  data: ReportsPdfData,
  sections: ReportSectionKey[] = ALL_REPORT_SECTIONS
): ReportOptions {
  const { kpis } = data;
  const has = (k: ReportSectionKey) => sections.includes(k);
  const out: ReportSection<unknown>[] = [];

  if (has("kpis")) {
    const rows: KpiRow[] = [
      { metric: "Revenue", current: fmtMoney(kpis.revenue.current), previous: fmtMoney(kpis.revenue.prev), change: change(kpis.revenue.current, kpis.revenue.prev), up: kpis.revenue.current >= kpis.revenue.prev },
      { metric: "Net profit", current: fmtMoney(kpis.profit.current), previous: fmtMoney(kpis.profit.prev), change: change(kpis.profit.current, kpis.profit.prev), up: kpis.profit.current >= kpis.profit.prev },
      { metric: "Orders", current: fmtNumber(kpis.orders.current), previous: fmtNumber(kpis.orders.prev), change: change(kpis.orders.current, kpis.orders.prev), up: kpis.orders.current >= kpis.orders.prev },
      { metric: "Delivered", current: fmtNumber(kpis.deliveries.current), previous: fmtNumber(kpis.deliveries.prev), change: change(kpis.deliveries.current, kpis.deliveries.prev), up: kpis.deliveries.current >= kpis.deliveries.prev },
      { metric: "Active customers", current: fmtNumber(kpis.customers.current), previous: fmtNumber(kpis.customers.prev), change: change(kpis.customers.current, kpis.customers.prev), up: kpis.customers.current >= kpis.customers.prev },
    ];
    out.push(
      reportSection<KpiRow>({
        heading: "Summary",
        caption: "Compared with the period of the same length just before it.",
        columns: [
          { key: "metric", header: "Metric", width: 58, bold: true, value: (r) => r.metric },
          { key: "current", header: "This period", width: 44, bold: true, value: (r) => r.current, tone: () => "ink" },
          { key: "previous", header: "Previous", width: 44, muted: true, value: (r) => r.previous },
          { key: "change", header: "Change", width: 32, align: "right", bold: true, value: (r) => r.change, tone: (r) => (r.up ? "success" : "danger") },
        ],
        rows,
      })
    );
  }

  if (has("revenue")) {
    const { rows, unit } = bucketTrend(data.revenueTrend);
    out.push(
      reportSection<TrendRow>({
        heading: unit === "day" ? "Daily revenue" : unit === "week" ? "Weekly revenue" : "Monthly revenue",
        caption: unit === "day" ? undefined : `Grouped by ${unit} to keep the report short.`,
        columns: [
          { key: "date", header: unit === "day" ? "Date" : unit === "week" ? "Week" : "Month", width: 38, value: (r) => r.label },
          { key: "orders", header: "Orders", width: 24, align: "right", value: (r) => fmtNumber(r.orders) },
          { key: "revenue", header: "Revenue", width: 40, align: "right", bold: true, value: (r) => fmtMoney(r.revenue), tone: () => "ink" },
          { key: "cost", header: "Expenses", width: 40, align: "right", muted: true, value: (r) => fmtMoney(r.cost) },
          { key: "profit", header: "Profit", width: 36, align: "right", bold: true, value: (r) => fmtMoney(r.profit), tone: (r) => (r.profit >= 0 ? "success" : "danger") },
        ],
        rows,
        total: {
          label: "Total",
          values: {
            orders: fmtNumber(sum(rows, (r) => r.orders)),
            revenue: fmtMoney(sum(rows, (r) => r.revenue)),
            cost: fmtMoney(sum(rows, (r) => r.cost)),
            profit: fmtMoney(sum(rows, (r) => r.profit)),
          },
        },
        emptyText: "No days in the selected period.",
      })
    );
  }

  if (has("products")) {
    const rows = [...data.productSales].sort((a, b) => b.revenue - a.revenue);
    const total = sum(rows, (r) => r.revenue);
    out.push(
      reportSection<ProductSalesRow>({
        heading: "Product sales",
        columns: [
          { key: "product", header: "Product", width: 56, bold: true, value: (r) => r.product, sub: (r) => r.category },
          { key: "units", header: "Units", width: 28, align: "right", value: (r) => fmtNumber(r.unitsSold) },
          { key: "revenue", header: "Revenue", width: 40, align: "right", bold: true, value: (r) => fmtMoney(r.revenue), tone: () => "ink" },
          { key: "share", header: "Share", width: 24, align: "right", muted: true, value: (r) => pct(r.revenue, total) },
          { key: "growth", header: "Growth", width: 30, align: "right", value: (r) => `${r.growth >= 0 ? "+" : ""}${r.growth.toFixed(1)}%`, tone: (r) => (r.growth >= 0 ? "success" : "danger") },
        ],
        rows,
        total: {
          label: "Total",
          values: {
            units: fmtNumber(sum(rows, (r) => r.unitsSold)),
            revenue: fmtMoney(total),
          },
        },
        emptyText: "No products sold in this period.",
      })
    );
  }

  if (has("customers")) {
    const rows = [...data.topCustomers].sort((a, b) => b.revenue - a.revenue);
    out.push(
      reportSection<TopCustomer>({
        heading: "Top customers",
        caption: "Ranked by revenue in the selected period.",
        columns: [
          { key: "name", header: "Customer", width: 56, bold: true, value: (r) => r.name, sub: (r) => r.type },
          { key: "orders", header: "Orders", width: 22, align: "right", value: (r) => fmtNumber(r.orders) },
          { key: "revenue", header: "Revenue", width: 36, align: "right", bold: true, value: (r) => fmtMoney(r.revenue), tone: () => "ink" },
          { key: "outstanding", header: "Outstanding", width: 36, align: "right", value: (r) => (r.outstanding > 0 ? fmtMoney(r.outstanding) : "Nil"), tone: (r) => (r.outstanding > 0 ? "danger" : "muted") },
          { key: "last", header: "Last order", width: 28, muted: true, value: (r) => shortDate(r.lastOrder) },
        ],
        rows,
        total: {
          label: "Total",
          values: {
            orders: fmtNumber(sum(rows, (r) => r.orders)),
            revenue: fmtMoney(sum(rows, (r) => r.revenue)),
            outstanding: fmtMoney(sum(rows, (r) => r.outstanding)),
          },
        },
        emptyText: "No customer orders in this period.",
      })
    );
  }

  if (has("delivery")) {
    const rows = data.deliveryStats;
    const total = sum(rows, (r) => r.count);
    const toneOf = (s: DeliveryStat["status"]) =>
      s === "Delivered" ? "success" : s === "Failed" ? "danger" : s === "Pending" ? "warning" : "info";
    out.push(
      reportSection<DeliveryStat>({
        heading: "Delivery status",
        columns: [
          { key: "status", header: "Status", width: 90, bold: true, value: (r) => r.status, tone: (r) => toneOf(r.status) },
          { key: "count", header: "Orders", width: 52, align: "right", value: (r) => fmtNumber(r.count) },
          { key: "share", header: "Share", width: 36, align: "right", muted: true, value: (r) => pct(r.count, total) },
        ],
        rows,
        total: { label: "Total", values: { count: fmtNumber(total) } },
      })
    );
  }

  if (has("financial")) {
    const block = (heading: string, rows: FinancialBreakdown[], tone: "success" | "danger") => {
      const sorted = [...rows].sort((a, b) => b.amount - a.amount);
      const total = sum(sorted, (r) => r.amount);
      return reportSection<FinancialBreakdown>({
        heading,
        columns: [
          { key: "category", header: "Category", width: 90, bold: true, value: (r) => r.category },
          { key: "amount", header: "Amount", width: 52, align: "right", value: (r) => fmtMoney(r.amount), tone: () => tone },
          { key: "share", header: "Share", width: 36, align: "right", muted: true, value: (r) => pct(r.amount, total) },
        ],
        rows: sorted,
        total: { label: "Total", values: { amount: fmtMoney(total) } },
      });
    };
    out.push(block("Income", data.income, "success"), block("Expenses", data.expense, "danger"));
  }

  const revenue = kpis.revenue.current;
  const profit = kpis.profit.current;

  return {
    title: "Business report",
    documentLabel: "Reports & analytics",
    orientation: "portrait",
    subtitle: [
      `Period: ${data.periodLabel}`,
      "amounts in Rs.",
      ...(data.isSample ? ["SAMPLE FIGURES - not connected to live data"] : []),
    ].join("  ·  "),
    kpis: [
      { label: "Revenue", value: fmtMoney(revenue) },
      { label: profit >= 0 ? "Net profit" : "Net loss", value: fmtMoney(Math.abs(profit)), tone: profit >= 0 ? "success" : "danger" },
      { label: "Margin", value: revenue > 0 ? `${((profit / revenue) * 100).toFixed(1)}%` : "0%" },
      { label: "Orders", value: fmtNumber(kpis.orders.current) },
    ],
    sections: out,
    fileName: "business-report",
  };
}

export const buildReportsPdf = (data: ReportsPdfData, sections?: ReportSectionKey[]) =>
  buildReportPdf(reportsPdfOptions(data, sections));
