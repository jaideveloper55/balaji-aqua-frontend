import dayjs from "dayjs";

export interface ExportableProduct {
  id: string;
  name: string;
  sku: string;
  categoryName?: string;
  categoryColor?: string;
  unit: string;
  basePrice: number;
  costPrice?: number;
  gstRate?: number;
  stock: number;
  minStock?: number;
  status: string;
  hsn?: string;
  createdAt?: string;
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

// ─── Products CSV ─────────────────────────────────────────────────────────────

export const generateProductsCSV = (products: ExportableProduct[]) => {
  const header = [
    "SKU",
    "Name",
    "Category",
    "Unit",
    "Selling Price (₹)",
    "Cost Price (₹)",
    "GST %",
    "Stock",
    "Min Stock",
    "Status",
    "HSN",
    "Added",
  ];
  const rows = products.map((p) => [
    p.sku,
    p.name,
    p.categoryName ?? "",
    p.unit,
    p.basePrice,
    p.costPrice ?? 0,
    p.gstRate ?? 0,
    p.stock,
    p.minStock ?? 0,
    p.status,
    p.hsn ?? "",
    p.createdAt ? dayjs(p.createdAt).format("DD MMM YYYY") : "",
  ]);
  downloadCsv(
    [header, ...rows],
    `products_${dayjs().format("YYYYMMDD_HHmmss")}.csv`
  );
};
