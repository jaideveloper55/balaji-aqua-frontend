import dayjs from "dayjs";
import {
  downloadReportPdf,
  fmtMoney,
  fmtNumber,
  reportSection,
  type Tone,
} from "../../../lib/pdf/reportPdf";

export interface SummaryData {
  cash: number;
  upi: number;
  bank: number;
  totalCollected: number;
  invoiceCount: number;
  totalBilled: number;
  creditSales: number;
  pending: number;
  dateFrom?: string;
  dateTo?: string;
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

// ─── Collection Summary PDF ───────────────────────────────────────────────────

export const generateSummaryPDF = async (data: SummaryData) => {
  const periodLabel =
    data.dateFrom && data.dateTo
      ? `${dayjs(data.dateFrom).format("DD MMM YYYY")} to ${dayjs(data.dateTo).format("DD MMM YYYY")}`
      : dayjs().format("DD MMM YYYY");
  const total = data.totalCollected;
  const share = (n: number) => (total > 0 ? `${Math.round((n / total) * 100)}%` : "0%");

  type ModeRow = { mode: string; amount: number; tone: Tone };
  type MetricRow = { metric: string; value: string; tone?: Tone };

  await downloadReportPdf({
    orientation: "portrait",
    title: "Collection summary",
    documentLabel: "Billing report",
    subtitle: `Period: ${periodLabel}  ·  amounts in Rs.`,
    kpis: [
      { label: "Collected", value: fmtMoney(data.totalCollected), tone: "success" },
      { label: "Invoices", value: fmtNumber(data.invoiceCount) },
      { label: "Billed", value: fmtMoney(data.totalBilled) },
      { label: "Pending", value: fmtMoney(data.pending), tone: data.pending > 0 ? "danger" : "success" },
    ],
    sections: [
      reportSection<ModeRow>({
        heading: "Collection by payment mode",
        columns: [
          { key: "mode", header: "Payment mode", width: 70, bold: true, value: (r) => r.mode, tone: (r) => r.tone },
          { key: "amount", header: "Amount", width: 60, value: (r) => fmtMoney(r.amount), tone: () => "ink" },
          { key: "share", header: "Share", width: 48, muted: true, value: (r) => share(r.amount) },
        ],
        rows: [
          { mode: "Cash", amount: data.cash, tone: "success" },
          { mode: "UPI", amount: data.upi, tone: "info" },
          { mode: "Bank transfer", amount: data.bank, tone: "violet" },
        ],
        total: { label: "Total collected", values: { amount: fmtMoney(total), share: total > 0 ? "100%" : "" } },
      }),
      reportSection<MetricRow>({
        heading: "Summary breakdown",
        columns: [
          { key: "metric", header: "Metric", width: 110, value: (r) => r.metric },
          { key: "value", header: "Value", width: 68, bold: true, value: (r) => r.value, tone: (r) => r.tone ?? "ink" },
        ],
        rows: [
          { metric: "Invoices generated", value: fmtNumber(data.invoiceCount) },
          { metric: "Total billed", value: fmtMoney(data.totalBilled) },
          { metric: "Total collected", value: fmtMoney(data.totalCollected), tone: "success" },
          { metric: "Credit sales", value: fmtMoney(data.creditSales), tone: data.creditSales > 0 ? "warning" : undefined },
          { metric: "Pending in range", value: fmtMoney(data.pending), tone: data.pending > 0 ? "danger" : "muted" },
        ],
      }),
    ],
    fileName: "summary",
  });
};


// ─── Collection Summary CSV ───────────────────────────────────────────────────

export const generateSummaryCSV = (data: SummaryData) => {
  const periodLabel =
    data.dateFrom && data.dateTo
      ? `${dayjs(data.dateFrom).format("DD MMM YYYY")} to ${dayjs(
          data.dateTo
        ).format("DD MMM YYYY")}`
      : dayjs().format("DD MMM YYYY");

  const rows: (string | number)[][] = [
    ["Collection Summary Report"],
    ["Period", periodLabel],
    ["Generated", dayjs().format("DD MMM YYYY, hh:mm a")],
    [],
    ["Metric", "Value (Rs.)"],
    ["Invoices Generated", data.invoiceCount],
    ["Total Billed", data.totalBilled],
    ["Total Collected", data.totalCollected],
    ["Cash", data.cash],
    ["UPI", data.upi],
    ["Bank Transfer", data.bank],
    ["Credit Sales", data.creditSales],
    ["Pending in Range", data.pending],
  ];
  downloadCsv(rows, `summary_${dayjs().format("YYYYMMDD_HHmmss")}.csv`);
};
