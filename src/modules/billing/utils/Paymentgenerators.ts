import dayjs from "dayjs";
import {
  downloadReportPdf,
  fmtMoney,
  fmtNumber,
  plural,
  reportSection,
  type Tone,
} from "../../../lib/pdf/reportPdf";

export interface ExportablePayment {
  paymentNo: string;
  date: string;
  time?: string;
  customerName: string;
  invoiceNo?: string;
  amount: number;
  mode: string;
  reference?: string;
  notes?: string;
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
  const csv = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
  downloadBlob(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }),
    filename
  );
};

// ─── PDF ────────────────────────────────────────────────────────────────────
const MODES: Record<string, { label: string; tone: Tone }> = {
  CASH: { label: "Cash", tone: "success" },
  UPI: { label: "UPI", tone: "info" },
  BANK_TRANSFER: { label: "Bank transfer", tone: "violet" },
  CREDIT: { label: "Credit", tone: "warning" },
};
const modeKey = (mode: string) => (mode ?? "").trim().toUpperCase().replace(/\s+/g, "_");
const modeInfo = (mode: string) => MODES[modeKey(mode)] ?? { label: mode || "-", tone: "neutral" as Tone };

export const generatePaymentsPDF = async (
  payments: ExportablePayment[],
  periodLabel?: string
) => {
  const total = payments.reduce((s, p) => s + (p.amount ?? 0), 0);
  const byMode = (key: string) =>
    payments.filter((p) => modeKey(p.mode) === key).reduce((s, p) => s + (p.amount ?? 0), 0);

  await downloadReportPdf({
    title: "Payment report",
    documentLabel: "Billing report",
    subtitle: `Period: ${periodLabel ?? dayjs().format("DD MMM YYYY")}  ·  ${plural(payments.length, "payment")}  ·  amounts in Rs.`,
    kpis: [
      { label: "Total collected", value: fmtMoney(total), tone: "success" },
      { label: "Payments", value: fmtNumber(payments.length) },
      { label: "Cash", value: fmtMoney(byMode("CASH")) },
      { label: "UPI", value: fmtMoney(byMode("UPI")) },
      { label: "Bank transfer", value: fmtMoney(byMode("BANK_TRANSFER")) },
    ],
    sections: [
      reportSection<ExportablePayment>({
        columns: [
          { key: "no", header: "Payment", width: 40, value: (p) => p.paymentNo, sub: (p) => [p.date, p.time].filter(Boolean).join(", ") },
          { key: "customer", header: "Customer", width: 62, align: "left", value: (p) => p.customerName },
          { key: "invoice", header: "Invoice", width: 38, muted: true, value: (p) => (p.invoiceNo && p.invoiceNo !== "—" ? p.invoiceNo : "-") },
          { key: "amount", header: "Amount", width: 34, bold: true, value: (p) => fmtNumber(p.amount), tone: () => "ink" },
          { key: "mode", header: "Mode", width: 32, bold: true, value: (p) => modeInfo(p.mode).label, tone: (p) => modeInfo(p.mode).tone },
          { key: "ref", header: "Reference", width: 59, muted: true, value: (p) => p.reference },
        ],
        rows: payments,
        total: { label: `Total  ·  ${plural(payments.length, "payment")}`, values: { amount: fmtMoney(total) } },
        emptyText: "No payments in this period.",
      }),
    ],
    fileName: "payments",
  });
};


export const generatePaymentsCSV = (payments: ExportablePayment[]) => {
  const header = [
    "Payment No",
    "Date",
    "Time",
    "Customer",
    "Invoice No",
    "Amount (Rs.)",
    "Mode",
    "Reference",
    "Notes",
  ];
  const rows = payments.map((p) => [
    p.paymentNo ?? "",
    p.date,
    p.time ?? "",
    p.customerName,
    p.invoiceNo ?? "",
    p.amount,
    p.mode,
    p.reference ?? "",
    p.notes ?? "",
  ]);
  downloadCsv(
    [header, ...rows],
    `payments_${dayjs().format("YYYYMMDD_HHmmss")}.csv`
  );
};
