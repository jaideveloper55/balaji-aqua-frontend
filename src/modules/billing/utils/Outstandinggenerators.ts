import dayjs from "dayjs";
import {
  downloadReportPdf,
  fmtMoney,
  fmtNumber,
  plural,
  reportSection,
  type Tone,
} from "../../../lib/pdf/reportPdf";

export interface ExportableOutstandingCustomer {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  type: string;
  outstandingBalance: number;
  overdueDays: number;
  riskLevel?: string;
  lastPaid?: string | null;
}

const escapeCsv = (val: unknown): string => {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const downloadCsv = (rows: (string | number)[][], filename: string) => {
  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, filename);
};

const TYPE_LABEL: Record<string, string> = {
  RESIDENTIAL: "Residential",
  COMMERCIAL: "Commercial",
  INDUSTRIAL: "Industrial",
};

const RISK: Record<string, { label: string; tone: Tone }> = {
  HIGH: { label: "High", tone: "danger" },
  MEDIUM: { label: "Medium", tone: "warning" },
  RECENT: { label: "Recent", tone: "success" },
  LOW: { label: "Low", tone: "success" },
};
const riskOf = (c: ExportableOutstandingCustomer) => {
  const key = c.riskLevel?.toUpperCase() ?? (c.overdueDays > 15 ? "HIGH" : c.overdueDays > 0 ? "MEDIUM" : "RECENT");
  return RISK[key] ?? { label: key, tone: "neutral" as Tone };
};

// ─── Outstanding PDF ──────────────────────────────────────────────────────────

export const generateOutstandingPDF = async (
  customers: ExportableOutstandingCustomer[]
) => {
  const totalOutstanding = customers.reduce((s, c) => s + (c.outstandingBalance ?? 0), 0);
  const highRisk = customers.filter((c) => riskOf(c).label === "High").length;
  const avgDays = customers.length
    ? Math.round(customers.reduce((s, c) => s + (c.overdueDays ?? 0), 0) / customers.length)
    : 0;

  await downloadReportPdf({
    title: "Outstanding report",
    documentLabel: "Billing report",
    subtitle: `As of ${dayjs().format("DD MMM YYYY")}  ·  ${plural(customers.length, "customer")} with dues  ·  amounts in Rs.`,
    kpis: [
      { label: "Total due", value: fmtMoney(totalOutstanding), tone: totalOutstanding > 0 ? "danger" : undefined },
      { label: "Customers", value: fmtNumber(customers.length) },
      { label: "High risk", value: fmtNumber(highRisk), tone: highRisk ? "danger" : undefined },
      { label: "Avg. overdue", value: `${avgDays} days`, tone: avgDays > 15 ? "warning" : undefined },
    ],
    sections: [
      reportSection<ExportableOutstandingCustomer>({
        columns: [
          { key: "customer", header: "Customer", width: 64, value: (c) => c.name, sub: (c) => c.customerCode },
          { key: "phone", header: "Phone", width: 34, value: (c) => c.phone },
          { key: "type", header: "Type", width: 30, muted: true, value: (c) => TYPE_LABEL[c.type] ?? c.type },
          { key: "due", header: "Outstanding", width: 36, bold: true, value: (c) => fmtNumber(c.outstandingBalance), tone: () => "danger" },
          { key: "days", header: "Overdue", width: 26, value: (c) => plural(c.overdueDays ?? 0, "day") },
          { key: "risk", header: "Risk", width: 24, bold: true, value: (c) => riskOf(c).label, tone: (c) => riskOf(c).tone },
          { key: "paid", header: "Last paid", width: 30, muted: true, value: (c) => (c.lastPaid ? dayjs(c.lastPaid).format("DD MMM YYYY") : "Never") },
        ],
        rows: customers,
        total: { label: `Total  ·  ${plural(customers.length, "customer")}`, values: { due: fmtMoney(totalOutstanding) } },
        emptyText: "No outstanding dues. Every customer is paid up.",
      }),
    ],
    fileName: "outstanding",
  });
};


// ─── Outstanding CSV ──────────────────────────────────────────────────────────

export const generateOutstandingCSV = (
  customers: ExportableOutstandingCustomer[]
) => {
  const header = [
    "Customer Code",
    "Name",
    "Phone",
    "Type",
    "Outstanding (Rs.)",
    "Days Overdue",
    "Risk",
    "Last Paid",
  ];
  const rows = customers.map((c) => [
    c.customerCode,
    c.name,
    c.phone ?? "",
    TYPE_LABEL[c.type] ?? c.type,
    c.outstandingBalance ?? 0,
    c.overdueDays ?? 0,
    c.riskLevel ??
      (c.overdueDays > 15 ? "HIGH" : c.overdueDays > 0 ? "MEDIUM" : "RECENT"),
    c.lastPaid ? dayjs(c.lastPaid).format("DD MMM YYYY") : "",
  ]);
  downloadCsv(
    [header, ...rows],
    `outstanding_${dayjs().format("YYYYMMDD_HHmmss")}.csv`
  );
};
