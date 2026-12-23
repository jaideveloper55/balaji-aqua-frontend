import {
  buildReportPdf,
  fmtMoney,
  fmtNumber,
  fmtUnit,
  plural,
  reportSection,
  type ReportOptions,
  type Tone,
} from "../../../lib/pdf/reportPdf";
import type { TenantId } from "../../auth/types/Auth";
import type { DashboardSummary } from "../types/Dashboard";

const dateLabel = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

type MetricRow = { metric: string; value: string; tone?: Tone };
type ModeRow = DashboardSummary["paymentMode"][number];
type DueRow = DashboardSummary["dueCustomers"][number];
type StockRow = DashboardSummary["stockRows"][number];

function dashboardReport(
  data: DashboardSummary, from: string, to: string, tenant: TenantId, company: string,
): ReportOptions {
  const k = data.kpis;
  const collected = data.paymentMode.reduce((s, m) => s + m.value, 0);
  const dues = data.dueCustomers.reduce((s, c) => s + c.outstandingBalance, 0);

  return {
    tenant,
    company,
    orientation: "portrait",
    title: "Dashboard report",
    documentLabel: "Business overview",
    subtitle: `Reporting period: ${dateLabel(from)} to ${dateLabel(to)}  ·  amounts in Rs.`,
    kpis: [
      { label: "Collected", value: fmtMoney(k.todayCollection), tone: "success" },
      { label: "Billed", value: fmtMoney(k.totalBilled) },
      { label: "Invoices", value: fmtNumber(k.todayInvoices) },
    ],
    sections: [
      ...(data.paymentMode.length
        ? [reportSection<ModeRow>({
            heading: "Payment breakdown",
            columns: [
              { key: "mode", header: "Payment method", width: 90, bold: true, value: (m) => m.name },
              { key: "value", header: "Collected", width: 52, value: (m) => fmtMoney(m.value), tone: () => "ink" },
              { key: "share", header: "Share", width: 36, muted: true, value: (m) => (collected > 0 ? `${Math.round((m.value / collected) * 100)}%` : "0%") },
            ],
            rows: data.paymentMode,
            total: { label: "Total", values: { value: fmtMoney(collected) } },
          })]
        : []),
      reportSection<MetricRow>({
        heading: "Current status",
        caption: "Balances, customer counts and stock at export time, independent of the reporting period.",
        columns: [
          { key: "metric", header: "Metric", width: 110, value: (r) => r.metric },
          { key: "value", header: "Current value", width: 68, bold: true, value: (r) => r.value, tone: (r) => r.tone ?? "ink" },
        ],
        rows: [
          { metric: "Total outstanding", value: fmtMoney(k.totalOutstanding), tone: k.totalOutstanding > 0 ? "danger" : undefined },
          { metric: "Customers with dues", value: fmtNumber(k.customersWithDues), tone: k.customersWithDues > 0 ? "warning" : undefined },
          { metric: "Total customers", value: fmtNumber(k.totalCustomers) },
          { metric: "Low-stock items", value: fmtNumber(k.lowStockCount), tone: k.lowStockCount > 0 ? "warning" : undefined },
          { metric: "Out-of-stock items", value: fmtNumber(k.outOfStockCount), tone: k.outOfStockCount > 0 ? "danger" : undefined },
        ],
      }),
      ...(data.dueCustomers.length
        ? [reportSection<DueRow>({
            heading: "Customers with dues",
            columns: [
              { key: "customer", header: "Customer", width: 84, value: (c) => c.name, sub: (c) => c.customerCode },
              { key: "days", header: "Overdue", width: 46, value: (c) => (c.overdueDays > 0 ? plural(c.overdueDays, "day") : "-"), tone: (c) => (c.overdueDays > 15 ? "danger" : c.overdueDays > 0 ? "warning" : "muted") },
              { key: "due", header: "Outstanding", width: 48, bold: true, value: (c) => fmtNumber(c.outstandingBalance), tone: () => "danger" },
            ],
            rows: data.dueCustomers,
            total: { label: `Total  ·  ${plural(data.dueCustomers.length, "customer")}`, values: { due: fmtMoney(dues) } },
          })]
        : []),
      ...(data.stockRows.length
        ? [reportSection<StockRow>({
            heading: "Stock levels",
            columns: [
              { key: "product", header: "Product", width: 84, value: (s) => s.name, sub: (s) => s.sku },
              {
                key: "stock", header: "In stock", width: 50, bold: true,
                value: (s) => fmtNumber(s.stock), unit: (s) => fmtUnit(s.unit),
                tone: (s) => (s.stock <= 0 ? "danger" : s.stock <= s.minStock ? "warning" : "ink"),
              },
              { key: "min", header: "Minimum", width: 44, muted: true, value: (s) => fmtNumber(s.minStock) },
            ],
            rows: data.stockRows,
          })]
        : []),
    ],
    fileName: "dashboard",
  };
}

export const buildDashboardPdf = (
  data: DashboardSummary, from: string, to: string, tenant: TenantId, company: string,
) => buildReportPdf(dashboardReport(data, from, to, tenant, company));

export async function exportDashboardPdf(
  data: DashboardSummary, from: string, to: string, tenant: TenantId, company: string,
) {
  const { pdf, fileName } = await buildDashboardPdf(data, from, to, tenant, company);
  pdf.save(fileName);
}
