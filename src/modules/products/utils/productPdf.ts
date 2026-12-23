import type { TenantId } from "../../auth/types/Auth";
import {
  buildReportPdf,
  fmtDate,
  fmtMoney,
  fmtNumber,
  fmtUnit,
  plural,
  reportSection,
  type ReportColumn,
  type ReportOptions,
  type Tone,
} from "../../../lib/pdf/reportPdf";
import type { ExportableProduct } from "./Productgenerators";

const normaliseStatus = (value: string) => value.replace(/[_\s]+/g, "").toUpperCase();
const statusInfo = (value: string): { label: string; tone: Tone } => {
  const status = normaliseStatus(value);
  if (status === "ACTIVE") return { label: "Active", tone: "success" };
  if (status === "OUTOFSTOCK") return { label: "Out of stock", tone: "danger" };
  if (status === "LOWSTOCK") return { label: "Low stock", tone: "warning" };
  if (!value) return { label: "-", tone: "neutral" };
  return { label: value.charAt(0).toUpperCase() + value.slice(1).toLowerCase(), tone: "neutral" };
};

const isOutOfStock = (p: ExportableProduct) => p.stock <= 0;
const isLowStock = (p: ExportableProduct) =>
  p.stock > 0 && (p.minStock ?? 0) > 0 && p.stock <= (p.minStock ?? 0);
const marginPct = (p: ExportableProduct) =>
  p.costPrice && p.costPrice > 0 && p.basePrice > 0
    ? Math.round(((p.basePrice - p.costPrice) / p.basePrice) * 100)
    : null;

function productReport(
  products: ExportableProduct[],
  tenant: TenantId,
  company: string,
  byCategory: boolean,
): ReportOptions {
  const categories = new Set(products.map((p) => p.categoryName || "Uncategorised"));
  const stockValue = products.reduce((sum, p) => sum + p.basePrice * p.stock, 0);
  const outCount = products.filter(isOutOfStock).length;
  const lowCount = products.filter(isLowStock).length;

  const columns: ReportColumn<ExportableProduct>[] = [
    { key: "product", header: "Product", width: byCategory ? 58 : 43, value: (p) => p.name, sub: (p) => p.sku || "-" },
    ...(byCategory
      ? []
      : [{ key: "category", header: "Category", width: 34, muted: true, value: (p: ExportableProduct) => p.categoryName || "Uncategorised" }]),
    { key: "selling", header: "Selling", width: byCategory ? 25 : 21, value: (p) => fmtNumber(p.basePrice) },
    { key: "cost", header: "Cost", width: byCategory ? 22 : 16, value: (p) => (p.costPrice ? fmtNumber(p.costPrice) : "-"), tone: (p) => (p.costPrice ? undefined : "muted") },
    {
      key: "margin", header: "Margin", width: byCategory ? 22 : 20,
      value: (p) => (marginPct(p) == null ? "-" : `${marginPct(p)}%`),
      tone: (p) => { const m = marginPct(p); return m == null || m === 0 ? "muted" : m < 0 ? "danger" : "success"; },
    },
    {
      key: "stock", header: "In stock", width: byCategory ? 32 : 28, bold: true,
      value: (p) => fmtNumber(p.stock), unit: (p) => fmtUnit(p.unit),
      tone: (p) => (isOutOfStock(p) ? "danger" : isLowStock(p) ? "warning" : "ink"),
    },
    { key: "value", header: "Stock value", width: byCategory ? 30 : 29, value: (p) => fmtNumber(p.basePrice * p.stock), tone: () => "ink" },
    { key: "gst", header: "GST", width: 14, value: (p) => `${p.gstRate ?? 0}%` },
    { key: "status", header: "Status", width: 31, bold: true, value: (p) => statusInfo(p.status).label, tone: (p) => statusInfo(p.status).tone },
    { key: "added", header: "Added", width: 29, muted: true, value: (p) => fmtDate(p.createdAt) },
  ];

  return {
    tenant,
    company,
    title: byCategory ? "Products by category" : "Product report",
    documentLabel: "Inventory report",
    subtitle: `Inventory snapshot  ·  ${plural(products.length, "product")} in ${plural(categories.size, "category", "categories")}  ·  amounts in Rs.`,
    kpis: [
      { label: "Total products", value: fmtNumber(products.length) },
      { label: "Active", value: fmtNumber(products.filter((p) => normaliseStatus(p.status) === "ACTIVE").length) },
      { label: "Out of stock", value: fmtNumber(outCount), tone: outCount ? "danger" : undefined },
      { label: "Low stock", value: fmtNumber(lowCount), tone: lowCount ? "warning" : undefined },
      { label: "Stock value", value: fmtMoney(stockValue) },
    ],
    sections: [
      reportSection<ExportableProduct>({
        columns,
        rows: products,
        groupBy: byCategory ? (p) => p.categoryName || "Uncategorised" : undefined,
        groupSummary: (rows) =>
          `${plural(rows.length, "product")}  ·  ${fmtMoney(rows.reduce((s, p) => s + p.basePrice * p.stock, 0))}`,
        total: { label: `Total  ·  ${plural(products.length, "product")}`, values: { value: fmtMoney(stockValue) } },
        emptyText: "No products to show.",
      }),
    ],
    fileName: "products",
  };
}

export const buildProductsPDF = (
  products: ExportableProduct[],
  tenant: TenantId,
  company: string,
  byCategory: boolean,
) => buildReportPdf(productReport(products, tenant, company, byCategory));

export async function generateProductsPDF(
  products: ExportableProduct[],
  tenant: TenantId,
  company: string,
  byCategory: boolean,
) {
  const { pdf, fileName } = await buildProductsPDF(products, tenant, company, byCategory);
  pdf.save(fileName);
}
