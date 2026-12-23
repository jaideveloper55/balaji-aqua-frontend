import dayjs from "dayjs";
import {
  downloadReportPdf,
  fmtMoney,
  fmtNumber,
  plural,
  reportSection,
  type Tone,
} from "../../../lib/pdf/reportPdf";

export interface ExportableCustomer {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  email?: string | null;
  type: string;
  status: string;
  outstandingBalance?: number;
  createdAt?: string;
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
}

const fmtDate = (d?: string | Date | null) =>
  d ? dayjs(d).format("DD MMM YYYY") : "—";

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

// ─── PDF ────────────────────────────────────────────────────────────────────
const STATUS_LABEL: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "success" },
  INACTIVE: { label: "Inactive", tone: "danger" },
};

export const generateCustomerListPDF = async (customers: ExportableCustomer[]) => {
  const totalOutstanding = customers.reduce((s, c) => s + (c.outstandingBalance ?? 0), 0);
  const withDues = customers.filter((c) => (c.outstandingBalance ?? 0) > 0).length;
  const activeCount = customers.filter((c) => c.status === "ACTIVE").length;

  await downloadReportPdf({
    title: "Customer report",
    documentLabel: "Customer report",
    subtitle: `As of ${fmtDate(new Date())}  ·  ${plural(customers.length, "customer")}  ·  amounts in Rs.`,
    kpis: [
      { label: "Total customers", value: fmtNumber(customers.length) },
      { label: "Active", value: fmtNumber(activeCount), tone: activeCount ? "success" : undefined },
      { label: "With dues", value: fmtNumber(withDues), tone: withDues ? "danger" : undefined },
      { label: "Total outstanding", value: fmtMoney(totalOutstanding), tone: totalOutstanding > 0 ? "danger" : undefined },
    ],
    sections: [
      reportSection<ExportableCustomer>({
        columns: [
          { key: "customer", header: "Customer", width: 62, value: (c) => c.name, sub: (c) => c.customerCode },
          { key: "phone", header: "Phone", width: 34, value: (c) => c.phone },
          { key: "email", header: "Email", width: 56, muted: true, value: (c) => c.email },
          { key: "type", header: "Type", width: 30, value: (c) => TYPE_LABEL[c.type] ?? c.type },
          {
            key: "status", header: "Status", width: 24, bold: true,
            value: (c) => STATUS_LABEL[c.status]?.label ?? c.status,
            tone: (c) => STATUS_LABEL[c.status]?.tone ?? "neutral",
          },
          {
            key: "due", header: "Outstanding", width: 32, bold: true,
            value: (c) => ((c.outstandingBalance ?? 0) > 0 ? fmtNumber(c.outstandingBalance) : "Nil"),
            tone: (c) => ((c.outstandingBalance ?? 0) > 0 ? "danger" : "success"),
          },
          { key: "joined", header: "Joined", width: 28, muted: true, value: (c) => fmtDate(c.createdAt) },
        ],
        rows: customers,
        total: { label: `Total  ·  ${plural(customers.length, "customer")}`, values: { due: fmtMoney(totalOutstanding) } },
        emptyText: "No customers to show.",
      }),
    ],
    fileName: "customers",
  });
};

// ─────────────────────────────────────────────────────────────────────────
// CSV
// ─────────────────────────────────────────────────────────────────────────

export const generateCustomerListCSV = (customers: ExportableCustomer[]) => {
  const header = [
    "Customer Code",
    "Name",
    "Phone",
    "Email",
    "Type",
    "Status",
    "Outstanding (Rs.)",
    "Address",
    "City",
    "State",
    "Joined",
  ];
  const rows = customers.map((c) => [
    c.customerCode,
    c.name,
    c.phone ?? "",
    c.email ?? "",
    TYPE_LABEL[c.type] ?? c.type,
    c.status,
    c.outstandingBalance ?? 0,
    c.addressLine1 ?? "",
    c.city ?? "",
    c.state ?? "",
    fmtDate(c.createdAt),
  ]);
  downloadCsv(
    [header, ...rows],
    `customers_${dayjs().format("YYYYMMDD_HHmmss")}.csv`
  );
};
