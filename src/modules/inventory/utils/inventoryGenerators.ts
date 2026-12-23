import dayjs from "dayjs";
import {
  downloadReportPdf,
  fmtNumber,
  fmtUnit,
  plural,
  reportSection,
  type Tone,
} from "../../../lib/pdf/reportPdf";
import { LowStockRow } from "../api/inventory.api";
import { StockItem, StockMovement } from "../types/Inventory";

const fmtDate = (d?: string | Date | null) =>
  d ? dayjs(d).format("DD MMM YYYY") : "—";

const escapeCsv = (val: unknown): string => {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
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


// ─── Stock List ─────────────────────────────────────────────────────────


const STOCK_STATUS: Record<string, { label: string; tone: Tone }> = {
  OUT_OF_STOCK: { label: "Out of stock", tone: "danger" },
  LOW_STOCK: { label: "Low stock", tone: "warning" },
};
const stockStatus = (status: string) => STOCK_STATUS[status] ?? { label: "In stock", tone: "success" as Tone };

export const generateStockListPDF = (items: StockItem[]) => {
  const out = items.filter((i) => i.status === "OUT_OF_STOCK").length;
  const low = items.filter((i) => i.status === "LOW_STOCK").length;
  const categories = new Set(items.map((i) => i.category || "Uncategorised"));

  return downloadReportPdf({
    title: "Stock list",
    documentLabel: "Inventory report",
    subtitle: `Stock snapshot  ·  ${plural(items.length, "product")} in ${plural(categories.size, "category", "categories")}`,
    kpis: [
      { label: "Products", value: fmtNumber(items.length) },
      { label: "In stock", value: fmtNumber(items.length - out - low), tone: "success" },
      { label: "Low stock", value: fmtNumber(low), tone: low ? "warning" : undefined },
      { label: "Out of stock", value: fmtNumber(out), tone: out ? "danger" : undefined },
      { label: "Reserved units", value: fmtNumber(items.reduce((s, i) => s + (i.reserved ?? 0), 0)) },
    ],
    sections: [
      reportSection<StockItem>({
        columns: [
          { key: "product", header: "Product", width: 58, value: (i) => i.name, sub: (i) => i.sku },
          { key: "category", header: "Category", width: 38, muted: true, value: (i) => i.category || "Uncategorised" },
          { key: "current", header: "Current", width: 28, value: (i) => fmtNumber(i.current), unit: (i) => fmtUnit(i.unit) },
          { key: "reserved", header: "Reserved", width: 26, value: (i) => fmtNumber(i.reserved) },
          {
            key: "available", header: "Available", width: 28, bold: true,
            value: (i) => fmtNumber(i.available), unit: (i) => fmtUnit(i.unit),
            tone: (i) => (i.status === "OUT_OF_STOCK" ? "danger" : i.status === "LOW_STOCK" ? "warning" : "ink"),
          },
          { key: "reorder", header: "Reorder level", width: 30, muted: true, value: (i) => fmtNumber(i.reorderLevel) },
          { key: "status", header: "Status", width: 32, bold: true, value: (i) => stockStatus(i.status).label, tone: (i) => stockStatus(i.status).tone },
        ],
        rows: items,
        emptyText: "No stock items to show.",
      }),
    ],
    fileName: "stock_list",
  });
};

export const generateStockListCSV = (items: StockItem[]) => {
  const header = [
    "Product",
    "SKU",
    "Category",
    "Current",
    "Reserved",
    "Available",
    "Unit",
    "Reorder Level",
    "Status",
  ];
  const rows = items.map((i) => [
    i.name,
    i.sku ?? "",
    i.category ?? "",
    i.current ?? 0,
    i.reserved ?? 0,
    i.available ?? 0,
    i.unit ?? "",
    i.reorderLevel ?? 0,
    i.status ?? "",
  ]);
  downloadCsv(
    [header, ...rows],
    `stock_list_${dayjs().format("YYYYMMDD_HHmmss")}.csv`
  );
};

// ─── Low Stock Alerts ───────────────────────────────────────────────────

export const generateLowStockPDF = (items: LowStockRow[]) => {
  const critical = items.filter((i) => i.critical).length;
  const sorted = [...items].sort((a, b) => Number(b.critical) - Number(a.critical) || b.deficit - a.deficit);

  return downloadReportPdf({
    title: "Low stock alerts",
    documentLabel: "Inventory report",
    subtitle: `${plural(items.length, "item")} below reorder level  ·  most urgent first`,
    kpis: [
      { label: "Total alerts", value: fmtNumber(items.length), tone: items.length ? "warning" : undefined },
      { label: "Critical", value: fmtNumber(critical), tone: critical ? "danger" : undefined },
      { label: "Low", value: fmtNumber(items.length - critical), tone: items.length - critical ? "warning" : undefined },
      { label: "Units to reorder", value: fmtNumber(items.reduce((s, i) => s + (i.deficit ?? 0), 0)) },
    ],
    sections: [
      reportSection<LowStockRow>({
        columns: [
          { key: "product", header: "Product", width: 62, value: (i) => i.name, sub: (i) => i.sku },
          { key: "category", header: "Category", width: 42, muted: true, value: (i) => i.category || "Uncategorised" },
          {
            key: "current", header: "Current", width: 30, bold: true,
            value: (i) => fmtNumber(i.current), unit: (i) => fmtUnit(i.unit),
            tone: (i) => (i.critical ? "danger" : "warning"),
          },
          { key: "reorder", header: "Reorder level", width: 32, muted: true, value: (i) => fmtNumber(i.reorderLevel) },
          { key: "deficit", header: "Short by", width: 30, bold: true, value: (i) => fmtNumber(i.deficit), unit: (i) => fmtUnit(i.unit) },
          {
            key: "severity", header: "Severity", width: 30, bold: true,
            value: (i) => (i.critical ? "Critical" : "Low"),
            tone: (i) => (i.critical ? "danger" : "warning"),
          },
        ],
        rows: sorted,
        emptyText: "No low stock alerts. Everything is above its reorder level.",
      }),
    ],
    fileName: "low_stock_alerts",
  });
};

export const generateLowStockCSV = (items: LowStockRow[]) => {
  const header = [
    "Product",
    "SKU",
    "Category",
    "Current",
    "Reorder Level",
    "Deficit",
    "Critical",
  ];
  const rows = items.map((i) => [
    i.name,
    i.sku ?? "",
    i.category ?? "",
    i.current ?? 0,
    i.reorderLevel ?? 0,
    i.deficit ?? 0,
    i.critical ? "Yes" : "No",
  ]);
  downloadCsv(
    [header, ...rows],
    `low_stock_alerts_${dayjs().format("YYYYMMDD_HHmmss")}.csv`
  );
};

// ─── Movement History ───────────────────────────────────────────────────


const MOVEMENT_TYPE: Record<StockMovement["type"], { label: string; tone: Tone; sign: string }> = {
  STOCK_IN: { label: "Stock in", tone: "success", sign: "+" },
  STOCK_OUT: { label: "Stock out", tone: "danger", sign: "-" },
  ADJUSTMENT: { label: "Adjustment", tone: "warning", sign: "" },
};
const movementType = (type: string) =>
  MOVEMENT_TYPE[type as StockMovement["type"]] ?? { label: type, tone: "neutral" as Tone, sign: "" };

export const generateMovementsPDF = (
  movements: StockMovement[],
  from?: string,
  to?: string
) => {
  const qtyOf = (type: StockMovement["type"]) =>
    movements.filter((m) => m.type === type).reduce((s, m) => s + Math.abs(m.quantity ?? 0), 0);
  const period = from && to ? `${fmtDate(from)} to ${fmtDate(to)}` : "All time";

  return downloadReportPdf({
    title: "Stock movement history",
    documentLabel: "Inventory report",
    subtitle: `Period: ${period}  ·  ${plural(movements.length, "movement")}`,
    kpis: [
      { label: "Movements", value: fmtNumber(movements.length) },
      { label: "Units in", value: fmtNumber(qtyOf("STOCK_IN")), tone: "success" },
      { label: "Units out", value: fmtNumber(qtyOf("STOCK_OUT")), tone: "danger" },
      { label: "Adjustments", value: fmtNumber(movements.filter((m) => m.type === "ADJUSTMENT").length) },
    ],
    sections: [
      reportSection<StockMovement>({
        columns: [
          { key: "date", header: "Date", width: 30, value: (m) => fmtDate(m.date), sub: (m) => (m.date ? dayjs(m.date).format("h:mm a") : "") },
          { key: "product", header: "Product", width: 54, align: "left", value: (m) => m.product?.name, sub: (m) => m.product?.sku },
          { key: "type", header: "Type", width: 28, bold: true, value: (m) => movementType(m.type).label, tone: (m) => movementType(m.type).tone },
          {
            key: "qty", header: "Qty", width: 22, bold: true,
            value: (m) => `${movementType(m.type).sign}${fmtNumber(Math.abs(m.quantity ?? 0))}`,
            tone: (m) => movementType(m.type).tone,
          },
          { key: "balance", header: "Balance", width: 24, value: (m) => fmtNumber(m.balance) },
          { key: "source", header: "Source", width: 30, muted: true, value: (m) => m.source },
          { key: "ref", header: "Reference", width: 32, muted: true, value: (m) => m.referenceId },
          { key: "remarks", header: "Remarks", width: 45, align: "left", muted: true, value: (m) => m.remarks },
        ],
        rows: movements,
        emptyText: "No stock movements in this period.",
      }),
    ],
    fileName: "stock_movements",
  });
};

export const generateMovementsCSV = (movements: StockMovement[]) => {
  const header = [
    "Date",
    "Product",
    "SKU",
    "Type",
    "Quantity",
    "Balance",
    "Source",
    "Reference",
    "Remarks",
  ];
  const rows = movements.map((m) => [
    fmtDate(m.date),
    m.product?.name ?? "",
    m.product?.sku ?? "",
    m.type ?? "",
    m.quantity ?? 0,
    m.balance ?? 0,
    m.source ?? "",
    m.referenceId ?? "",
    m.remarks ?? "",
  ]);
  downloadCsv(
    [header, ...rows],
    `stock_movements_${dayjs().format("YYYYMMDD_HHmmss")}.csv`
  );
};
