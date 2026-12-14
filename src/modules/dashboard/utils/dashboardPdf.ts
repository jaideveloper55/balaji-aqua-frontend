import jsPDF from "jspdf";
import autoTable, { type UserOptions } from "jspdf-autotable";
import { brandPalettes } from "../../../config/brandPalette";
import type { TenantId } from "../../auth/types/Auth";
import type { DashboardSummary } from "../types/Dashboard";

const money = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const amount = (value: number) => `Rs. ${money.format(value)}`;
const dateLabel = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString(
  "en-GB", { day: "numeric", month: "short", year: "numeric" },
);

export function buildDashboardPdf(
  data: DashboardSummary, from: string, to: string, tenant: TenantId,
  company: string, logo?: Uint8Array,
) {
  const doc = new jsPDF({ compress: true });
  const palette = brandPalettes[tenant];
  const ink = "#172B42";
  const muted = "#495D70";
  const left = 16;
  const right = 194;
  const generated = new Date().toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
  doc.setProperties({ title: `Dashboard report | ${company}`, author: company });

  function text(value: string, x: number, y: number, size: number, color = ink, bold = false) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color);
    doc.text(value, x, y);
  }

  doc.setFillColor(palette.primary);
  doc.rect(0, 0, 210, 3, "F");
  if (logo) {
    doc.addImage(logo, "PNG", left, 7, 29, 29);
  } else {
    doc.setFillColor(palette.primary);
    doc.roundedRect(left, 12, 21, 18, 3, 3, "F");
    text(tenant === "royal-beverage" ? "RB" : "SBA", left + 4, 24, 16, palette.onPrimary, true);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  const companyLines: string[] = doc.splitTextToSize(company, 142);
  text(companyLines.join("\n"), 50, 18, 13, ink, true);
  const headerEnd = 30 + (companyLines.length - 1) * 6;
  text(`Generated ${generated}`, 50, headerEnd - 5, 9, muted);
  doc.setDrawColor("#D9E2EA");
  doc.line(left, headerEnd + 6, right, headerEnd + 6);
  text("Dashboard report", left, headerEnd + 22, 25, ink, true);
  text(`Reporting period: ${dateLabel(from)} to ${dateLabel(to)}`, left, headerEnd + 31, 11, muted);
  let y = headerEnd + 47;

  function section(title: string, caption?: string) {
    if (y > 235) { doc.addPage(); y = 23; }
    text(title, left, y, 15, ink, true);
    y += 4;
    if (caption) { text(caption, left, y + 3, 9, muted); y += 9; }
  }
  function table(head: string[], body: string[][], numeric: number[]) {
    const columnStyles: UserOptions["columnStyles"] = {};
    for (const index of numeric) columnStyles[index] = { halign: "right" };
    autoTable(doc, {
      startY: y, head: [head], body, columnStyles, theme: "plain",
      margin: { top: 18, left, right: 16, bottom: 22 },
      styles: { textColor: ink, fontSize: 10, cellPadding: 3.4, overflow: "linebreak" },
      headStyles: { fillColor: palette.canvas, textColor: ink, fontStyle: "bold" },
      alternateRowStyles: { fillColor: "#F7F9FB" },
      rowPageBreak: "avoid",
      didParseCell: ({ section, column, cell }) => {
        if (section === "head" && numeric.includes(column.index)) cell.styles.halign = "right";
      },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 13;
  }

  section("Collection & billing");
  const k = data.kpis;
  const cards = [
    ["Total collected", amount(k.todayCollection)],
    ["Total billed", amount(k.totalBilled)],
    ["Invoices generated", k.todayInvoices.toLocaleString("en-IN")],
  ];
  cards.forEach(([label, value], index) => {
    const x = left + index * 61;
    doc.setFillColor(palette.canvas);
    doc.roundedRect(x, y, 56, 27, 2, 2, "F");
    text(label, x + 4, y + 8, 9, muted);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    const size = Math.min(16, 16 * 48 / doc.getTextWidth(value));
    text(value, x + 4, y + 20, size, ink, true);
  });
  y += 42;
  if (data.paymentMode.length) {
    section("Payment breakdown");
    table(["Payment method", "Collected"], data.paymentMode.map(m => [m.name, amount(m.value)]), [1]);
  }
  section("Current status", "Balances, customer counts and stock at export time, independent of the reporting period.");
  table(["Metric", "Current value"], [
    ["Total outstanding", amount(k.totalOutstanding)],
    ["Customers with dues", String(k.customersWithDues)],
    ["Total customers", String(k.totalCustomers)],
    ["Low-stock items", String(k.lowStockCount)],
    ["Out-of-stock items", String(k.outOfStockCount)],
  ], [1]);
  if (data.dueCustomers.length) {
    section("Customers with dues");
    table(["Customer", "Code", "Days overdue", "Outstanding"], data.dueCustomers.map(c =>
      [c.name, c.customerCode, c.overdueDays > 0 ? String(c.overdueDays) : "-", amount(c.outstandingBalance)]), [2, 3]);
  }
  if (data.stockRows.length) {
    section("Stock levels");
    table(["Product", "SKU", "Stock", "Minimum", "Unit"], data.stockRows.map(s =>
      [s.name, s.sku, String(s.stock), String(s.minStock), s.unit]), [2, 3]);
  }
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setDrawColor("#D9E2EA");
    doc.line(left, 280, right, 280);
    text("Dashboard report", left, 287, 9, muted);
    doc.text(`Page ${page} of ${pages}`, right, 287, { align: "right" });
  }
  return doc;
}

export async function exportDashboardPdf(
  data: DashboardSummary, from: string, to: string, tenant: TenantId, company: string,
) {
  let logo: Uint8Array | undefined;
  if (tenant === "sri-balaji-aqua") {
    const response = await fetch("/images/balaji-aqua-logo.png");
    if (!response.ok) throw new Error("Could not load the company logo.");
    logo = new Uint8Array(await response.arrayBuffer());
  }
  const doc = buildDashboardPdf(data, from, to, tenant, company, logo);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "_").slice(0, 15);
  doc.save(`dashboard_${stamp}.pdf`);
}
