import dayjs from "dayjs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { brandPalettes } from "../../../config/brandPalette";
import type { TenantId } from "../../auth/types/Auth";
import type { ExportableProduct } from "./Productgenerators";

const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const ink = "#182B40";
const muted = "#485A69";
const statusLabel = (value: string) => {
  const status = value.replace(/[_\s]+/g, "").toUpperCase();
  if (status === "OUTOFSTOCK") return "Out of stock";
  if (status === "LOWSTOCK") return "Low stock";
  return value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : "-";
};

export async function generateProductsPDF(
  products: ExportableProduct[], tenant: TenantId, company: string, byCategory: boolean,
) {
  const pdf = new jsPDF({ orientation: "landscape", compress: true });
  const palette = brandPalettes[tenant];
  const title = byCategory ? "Products by category" : "Product report";
  const now = dayjs();
  const margin = 14;
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const content = width - margin * 2;
  pdf.setProperties({ title: title + " | " + company, author: company });
  pdf.setFillColor(palette.primary);
  pdf.rect(0, 0, width, 2, "F");

  if (tenant === "sri-balaji-aqua") {
    const response = await fetch("/images/balaji-aqua-logo.png");
    if (!response.ok) throw new Error("Could not load the company logo.");
    pdf.addImage(new Uint8Array(await response.arrayBuffer()), "PNG", margin, 4, 34, 34);
  } else {
    pdf.setFillColor(palette.primary);
    pdf.roundedRect(margin, 10, 26, 21, 3, 3, "F");
    pdf.setTextColor(palette.onPrimary);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.text("RB", margin + 13, 23, { align: "center" });
  }
  pdf.setTextColor(muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  const nameLines = pdf.splitTextToSize(company, 148) as string[];
  pdf.text(nameLines, 53, 15);
  const titleY = 27 + (nameLines.length - 1) * 5;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(24);
  pdf.setTextColor(ink);
  pdf.text(title, 53, titleY);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(muted);
  pdf.text("Inventory snapshot", width - margin, 15, { align: "right" });
  pdf.text(now.format("DD MMM YYYY, h:mm A"), width - margin, 22, { align: "right" });

  const metrics = [
    ["Total products", number.format(products.length)],
    ["Active", number.format(products.filter(p => p.status.toUpperCase() === "ACTIVE").length)],
    ["Out of stock", number.format(products.filter(p => p.stock === 0).length)],
    ["Low stock", number.format(products.filter(p => p.stock > 0 && p.stock <= (p.minStock ?? 0)).length)],
    ["Stock at selling price", "Rs. " + number.format(products.reduce((sum, p) => sum + p.basePrice * p.stock, 0))],
  ];
  const bandY = titleY + 13;
  pdf.setFillColor(palette.canvas);
  pdf.roundedRect(margin, bandY, content, 26, 2, 2, "F");
  metrics.forEach(([label, value], i) => {
    const block = content / metrics.length;
    const x = margin + i * block;
    if (i) {
      pdf.setDrawColor("#D3DFE6");
      pdf.line(x, bandY + 5, x, bandY + 21);
    }
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(muted);
    pdf.text(label, x + 5, bandY + 9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(ink);
    pdf.setFontSize(17);
    pdf.setFontSize(Math.min(17, 17 * (block - 10) / pdf.getTextWidth(value)));
    pdf.text(value, x + 5, bandY + 20);
  });

  autoTable(pdf, {
    startY: bandY + 33,
    margin: { left: margin, right: margin, top: 16, bottom: 17 },
    head: [["Product / SKU", "Category", "Selling price", "Cost price", "Stock / unit", "GST", "Status", "Added"]],
    body: products.map(p => [
      p.name + "\n" + p.sku, p.categoryName || "-", number.format(p.basePrice),
      p.costPrice == null ? "-" : number.format(p.costPrice),
      number.format(p.stock) + " " + p.unit, (p.gstRate ?? 0) + "%",
      statusLabel(p.status), p.createdAt ? dayjs(p.createdAt).format("DD MMM YYYY") : "-",
    ]),
    theme: "plain", rowPageBreak: "avoid", showHead: "everyPage",
    styles: { fontSize: 10, textColor: ink, cellPadding: 3, valign: "middle", overflow: "linebreak" },
    headStyles: { fillColor: palette.primary, textColor: palette.onPrimary, fontSize: 9, fontStyle: "bold" },
    alternateRowStyles: { fillColor: "#F4F7FA" },
    columnStyles: {
      0: { cellWidth: 53 }, 1: { cellWidth: 38 }, 2: { halign: "right" },
      3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" }, 7: { cellWidth: 28 },
    },
    didParseCell: ({ column, cell, section }) => {
      if (column.index >= 2 && column.index <= 5) cell.styles.halign = "right";
      if (section === "body" && column.index === 6) {
        const tones: Record<string, string> = { Active: "#146346", "Out of stock": "#A12E25", "Low stock": "#885107" };
        cell.styles.textColor = tones[String(cell.raw)] ?? muted;
        cell.styles.fontStyle = "bold";
      }
    },
  });
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setDrawColor("#D4DFE7");
    pdf.line(margin, height - 13, width - margin, height - 13);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(muted);
    pdf.text(title + "  |  Prices in INR", margin, height - 8);
    pdf.text(`Page ${i} of ${pages}`, width - margin, height - 8, { align: "right" });
  }
  pdf.save(`products_${now.format("YYYYMMDD_HHmmss")}.pdf`);
}
