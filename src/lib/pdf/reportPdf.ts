/**
 * Shared PDF report builder.
 *
 * Every list/summary export in the app (products, customers, inventory,
 * billing, expenses, dashboard) goes through `downloadReportPdf`, so all
 * reports share one look: brand header, title, KPI cards, rounded tables
 * with a dark header row, optional grouping and totals, and a page footer.
 *
 * Usage:
 *   await downloadReportPdf({
 *     title: "Customer report",
 *     documentLabel: "Customer report",
 *     subtitle: "As of 17 Dec 2026",
 *     kpis: [{ label: "Customers", value: 42 }],
 *     sections: [reportSection<Customer>({ columns, rows })],
 *     fileName: "customers",
 *   });
 */
import dayjs from "dayjs";
import jsPDF from "jspdf";
import autoTable, { type CellInput, type RowInput } from "jspdf-autotable";
import { brandPalettes } from "../../config/brandPalette";
import { TENANT_CONFIG } from "../../modules/auth/constants/constants";
import type { TenantId } from "../../modules/auth/types/Auth";
import { useAuthStore } from "../../store/auth.store";

// ─── Design tokens ──────────────────────────────────────────────────────────
const INK = "#111827";
const BODY = "#1F2937";
const MUTED = "#6B7280";
const BORDER = "#E5E7EB";
const SURFACE = "#FAFAFA";
const HEAD = "#111111";
const RADIUS = 3;
const MARGIN = 16;

export const TONE_COLORS = {
  success: "#15803D",
  danger: "#B42318",
  warning: "#B54708",
  info: "#1D4ED8",
  violet: "#6D28D9",
  neutral: "#4B5563",
  muted: MUTED,
  ink: INK,
} as const;
export type Tone = keyof typeof TONE_COLORS;

// ─── Formatting helpers (shared by every report) ───────────────────────────
const numberFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export const fmtNumber = (value: number | null | undefined) => numberFormat.format(value ?? 0);
export const fmtMoney = (value: number | null | undefined) => `Rs. ${fmtNumber(value)}`;
export const fmtDate = (value?: string | Date | null) =>
  value ? dayjs(value).format("DD MMM YYYY") : "-";
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${fmtNumber(n)} ${n === 1 ? one : many}`;

const UNIT_LABELS: Record<string, string> = {
  PCS: "pcs", PIECE: "pcs", PIECES: "pcs",
  LITRE: "L", LITER: "L", ML: "ml", MILLILITRE: "ml", MILLILITER: "ml",
  KG: "kg", KILOGRAM: "kg", GRAM: "g", G: "g",
  BOX: "box", CARTON: "carton",
};
export const fmtUnit = (unit?: string | null) =>
  unit ? UNIT_LABELS[unit.toUpperCase()] ?? unit.toLowerCase() : "";

/** Helvetica can't draw ₹, so swap it for "Rs. " anywhere it slips in. */
const clean = (text: unknown) =>
  text == null || text === "" ? "-" : String(text).replace(/₹\s?/g, "Rs. ");

// ─── Public types ───────────────────────────────────────────────────────────
export interface ReportColumn<T> {
  key: string;
  header: string;
  /** Fixed width in mm. Columns without one share the remaining width. */
  width?: number;
  /** Defaults: first column left, the rest centred. */
  align?: "left" | "center" | "right";
  value: (row: T) => string | number | null | undefined;
  /** Second, smaller grey line under the value (e.g. SKU, code, time). */
  sub?: (row: T) => string | null | undefined;
  /** Small grey unit drawn right after the value (e.g. "pcs"). */
  unit?: (row: T) => string | null | undefined;
  tone?: (row: T) => Tone | undefined;
  bold?: boolean | ((row: T) => boolean);
  muted?: boolean;
}

export interface ReportSection<T> {
  /** Heading drawn above the table (useful when a report has several tables). */
  heading?: string;
  caption?: string;
  columns: ReportColumn<T>[];
  rows: T[];
  /** Group rows under shaded headings, e.g. by category. */
  groupBy?: (row: T) => string;
  groupSummary?: (rows: T[]) => string;
  /** Sort group headings A–Z (default) or keep them in the order rows arrive. */
  groupOrder?: "alpha" | "input";
  /** Bold total row: label spans up to the first column that has a value. */
  total?: { label: string; values: Record<string, string> };
  emptyText?: string;
}

export interface ReportKpi {
  label: string;
  value: string | number;
  tone?: Tone;
}

export interface ReportOptions {
  title: string;
  /** Small line under the company name, e.g. "Inventory report". */
  documentLabel?: string;
  subtitle?: string;
  kpis?: ReportKpi[];
  sections: ReportSection<unknown>[];
  /** Base file name; a timestamp and .pdf are added. */
  fileName: string;
  orientation?: "landscape" | "portrait";
  /** Defaults to the active company from the auth store. */
  tenant?: TenantId;
  company?: string;
}

/** Keeps row typing for one section while allowing mixed sections in a report. */
export const reportSection = <T>(section: ReportSection<T>) =>
  section as unknown as ReportSection<unknown>;

/** Active company's theme and name — the same source every screen uses. */
export const getReportBranding = (): { tenant: TenantId; company: string } => {
  const state = useAuthStore.getState();
  const tenant = state.getActiveTenant();
  return { tenant, company: state.getActiveCompany()?.name ?? TENANT_CONFIG[tenant].name };
};

const loadLogo = async (tenant: TenantId) => {
  if (tenant !== "sri-balaji-aqua") return undefined;
  const response = await fetch("/images/balaji-aqua-logo.png");
  if (!response.ok) throw new Error("Could not load the company logo.");
  return new Uint8Array(await response.arrayBuffer());
};

// ─── Builder ────────────────────────────────────────────────────────────────
export async function buildReportPdf(options: ReportOptions) {
  const branding = getReportBranding();
  const tenant = options.tenant ?? branding.tenant;
  const company = options.company ?? branding.company;
  const palette = brandPalettes[tenant];
  const logoBytes = await loadLogo(tenant);

  const pdf = new jsPDF({
    orientation: options.orientation ?? "landscape",
    unit: "mm",
    format: "a4",
    compress: true,
  });
  const now = dayjs();
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const content = width - MARGIN * 2;
  const rightX = width - MARGIN;
  const bottomLimit = height - 15;
  pdf.setProperties({ title: `${options.title} | ${company}`, author: company });

  // ── Header: logo, company, generated date, brand rule ──
  const logo = 17;
  const headerY = 10;
  if (logoBytes) {
    pdf.addImage(logoBytes, "PNG", MARGIN - 1, headerY - 1, logo + 2, logo + 2);
  } else {
    const initials = company.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
    pdf.setFillColor(palette.primary);
    pdf.roundedRect(MARGIN, headerY, logo, logo, 4, 4, "F");
    pdf.setTextColor(palette.onPrimary);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text(initials || "•", MARGIN + logo / 2, headerY + logo / 2, { align: "center", baseline: "middle" });
  }
  const brandX = MARGIN + logo + 6;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.setTextColor(INK);
  pdf.text(company, brandX, headerY + 7.5);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10.5);
  pdf.setTextColor(MUTED);
  pdf.text(options.documentLabel ?? "Business report", brandX, headerY + 13.5);

  pdf.setFontSize(10);
  pdf.text("Generated", rightX, headerY + 6.5, { align: "right" });
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);
  pdf.setTextColor(INK);
  pdf.text(now.format("DD MMM YYYY, h:mm a"), rightX, headerY + 12.5, { align: "right" });

  const ruleY = headerY + logo + 4;
  pdf.setFillColor(palette.primary);
  pdf.rect(MARGIN, ruleY, content, 0.9, "F");

  // ── Title ──
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(22);
  pdf.setTextColor(INK);
  pdf.text(options.title, MARGIN, ruleY + 12.5);
  let y = ruleY + 15;
  if (options.subtitle) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(MUTED);
    const lines = pdf.splitTextToSize(clean(options.subtitle), content) as string[];
    pdf.text(lines, MARGIN, ruleY + 19);
    y = ruleY + 19 + (lines.length - 1) * 5;
  }

  // ── KPI cards (wrap to a second row after 5) ──
  const kpis = options.kpis ?? [];
  if (kpis.length) {
    const perRow = Math.min(kpis.length, 5);
    const gap = 5;
    const cardH = 20;
    const cardW = (content - gap * (perRow - 1)) / perRow;
    let cardY = y + 6;
    kpis.forEach((kpi, i) => {
      const col = i % perRow;
      if (i > 0 && col === 0) cardY += cardH + gap;
      const x = MARGIN + col * (cardW + gap);
      pdf.setFillColor(SURFACE);
      pdf.setDrawColor(BORDER);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(x, cardY, cardW, cardH, RADIUS, RADIUS, "FD");
      // Accent edge: the card's own rounded shape, clipped to a thin strip.
      pdf.saveGraphicsState();
      pdf.rect(x - 0.5, cardY - 0.5, 1.7, cardH + 1, null);
      pdf.clip();
      pdf.discardPath();
      pdf.setFillColor(palette.primary);
      pdf.roundedRect(x, cardY, cardW, cardH, RADIUS, RADIUS, "F");
      pdf.restoreGraphicsState();

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(MUTED);
      pdf.text(kpi.label, x + 7, cardY + 7.5);
      const value = clean(kpi.value);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(kpi.tone ? TONE_COLORS[kpi.tone] : INK);
      pdf.setFontSize(18);
      const maxW = cardW - 12;
      if (pdf.getTextWidth(value) > maxW) {
        pdf.setFontSize(Math.max(10, (18 * maxW) / pdf.getTextWidth(value)));
      }
      pdf.text(value, x + 7, cardY + 15.5);
    });
    y = cardY + cardH;
  }

  // ── Sections ──
  for (const section of options.sections) {
    y = drawSection(pdf, section, y + 7, { content, bottomLimit, canvas: palette.canvas });
  }

  // ── Footer on every page ──
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(BORDER);
    pdf.setLineWidth(0.3);
    pdf.line(MARGIN, height - 12, rightX, height - 12);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(MUTED);
    pdf.text(`${company}  ·  ${options.title}`, MARGIN, height - 7);
    pdf.text(`Page ${i} of ${pages}`, rightX, height - 7, { align: "right" });
  }

  return { pdf, fileName: `${options.fileName}_${now.format("YYYYMMDD_HHmmss")}.pdf` };
}

export async function downloadReportPdf(options: ReportOptions) {
  const { pdf, fileName } = await buildReportPdf(options);
  pdf.save(fileName);
}

// ─── One table ──────────────────────────────────────────────────────────────
type RowMeta =
  | { kind: "data"; row: unknown; zebra: boolean }
  | { kind: "group"; right: string }
  | { kind: "empty" };

function drawSection(
  pdf: jsPDF,
  section: ReportSection<unknown>,
  startY: number,
  layout: { content: number; bottomLimit: number; canvas: string },
) {
  const { columns } = section;
  let y = startY;

  // Keep a heading together with at least a few rows of its table.
  const headingH = (section.heading ? 7 : 0) + (section.caption ? 5 : 0);
  if (y + headingH + 30 > layout.bottomLimit) {
    pdf.addPage();
    y = 16;
  }
  if (section.heading) {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    pdf.setTextColor(INK);
    pdf.text(section.heading, MARGIN, y + 4);
    y += 7;
  }
  if (section.caption) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.setTextColor(MUTED);
    pdf.text(clean(section.caption), MARGIN, y + 2.5);
    y += 5;
  }
  if (headingH) y += 2;

  const alignOf = (index: number) => columns[index].align ?? (index === 0 ? "left" : "center");

  // Rows (with optional group headings)
  const meta: RowMeta[] = [];
  const body: RowInput[] = [];
  const cellsFor = (row: unknown): CellInput[] =>
    columns.map((col) => {
      const main = clean(col.value(row));
      const unit = col.unit?.(row);
      const sub = col.sub?.(row);
      // Reserve space for the grey second line so autotable sizes the row right
      // (the cell itself is drawn by hand in didDrawCell).
      return sub ? `${main}${unit ? ` ${unit}` : ""}\n.` : unit ? `${main} ${unit}` : main;
    });
  const pushRows = (rows: unknown[]) =>
    rows.forEach((row, i) => {
      meta.push({ kind: "data", row, zebra: i % 2 === 1 });
      body.push(cellsFor(row));
    });

  if (!section.rows.length) {
    meta.push({ kind: "empty" });
    body.push([{ content: section.emptyText ?? "Nothing to show for this period.", colSpan: columns.length }]);
  } else if (section.groupBy) {
    const groups = new Map<string, unknown[]>();
    section.rows.forEach((row) => {
      const key = section.groupBy!(row) || "Other";
      groups.set(key, [...(groups.get(key) ?? []), row]);
    });
    const entries = [...groups.entries()];
    if (section.groupOrder !== "input") entries.sort(([a], [b]) => a.localeCompare(b));
    entries.forEach(([name, rows]) => {
        meta.push({ kind: "group", right: section.groupSummary?.(rows) ?? plural(rows.length, "item") });
        body.push([{ content: name, colSpan: columns.length }]);
        pushRows(rows);
      });
  } else {
    pushRows(section.rows);
  }

  // Total row
  let foot: RowInput[] | undefined;
  if (section.total) {
    const firstValue = columns.findIndex((c) => c.key in section.total!.values);
    const span = firstValue > 0 ? firstValue : 1;
    const cells: CellInput[] = [{ content: section.total.label, colSpan: span, styles: { halign: "left" } }];
    for (let i = span; i < columns.length; i++) {
      const v = section.total.values[columns[i].key];
      cells.push({ content: v ? clean(v) : "", styles: { halign: alignOf(i) } });
    }
    foot = [cells];
  }

  const bounds = new Map<number, { top: number; bottom: number }>();
  const contentW = layout.content;

  // When every column has a width, scale them so the table fills the page exactly.
  const fixedTotal = columns.reduce((sum, c) => sum + (c.width ?? 0), 0);
  const allFixed = columns.every((c) => c.width);
  const scale = allFixed && fixedTotal > 0 ? contentW / fixedTotal : fixedTotal > contentW ? contentW / fixedTotal : 1;

  autoTable(pdf, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN, top: 16, bottom: 15 },
    head: [columns.map((c) => c.header.toUpperCase())],
    body,
    foot,
    theme: "plain",
    rowPageBreak: "avoid",
    showHead: "everyPage",
    showFoot: "lastPage",
    styles: {
      font: "helvetica",
      fontSize: 10,
      textColor: BODY,
      cellPadding: { top: 2.6, bottom: 2.6, left: 4, right: 4 },
      valign: "middle",
      overflow: "linebreak",
      lineColor: BORDER,
      lineWidth: { bottom: 0.25 },
    },
    headStyles: {
      fillColor: false,
      textColor: "#FFFFFF",
      fontSize: 8.5,
      fontStyle: "bold",
      cellPadding: { top: 4, bottom: 4, left: 4, right: 4 },
      lineWidth: 0,
    },
    footStyles: {
      fillColor: SURFACE,
      textColor: INK,
      fontStyle: "bold",
      fontSize: 10.5,
      lineWidth: 0,
      cellPadding: { top: 3.4, bottom: 3.4, left: 4, right: 4 },
    },
    columnStyles: Object.fromEntries(
      columns.flatMap((c, i) => (c.width ? [[i, { cellWidth: c.width * scale }]] : [])),
    ),

    didParseCell: ({ cell, column, row, section: part }) => {
      if (part === "head") {
        cell.styles.halign = alignOf(column.index);
        return;
      }
      if (part === "foot") return;
      // The rounded outline closes the table; no extra rule under the last row.
      if (!foot && row.index === body.length - 1) cell.styles.lineWidth = 0;
      const m = meta[row.index];
      if (m?.kind === "group") {
        cell.styles.fillColor = layout.canvas;
        cell.styles.textColor = INK;
        cell.styles.fontStyle = "bold";
        cell.styles.halign = "left";
        cell.styles.cellPadding = { top: 2.4, bottom: 2.4, left: 4, right: 4 };
        return;
      }
      if (m?.kind === "empty") {
        cell.styles.halign = "center";
        cell.styles.textColor = MUTED;
        cell.styles.cellPadding = { top: 6, bottom: 6, left: 4, right: 4 };
        return;
      }
      if (m?.kind !== "data") return;
      const col = columns[column.index];
      if (m.zebra) cell.styles.fillColor = SURFACE;
      cell.styles.halign = alignOf(column.index);
      if (col.muted) cell.styles.textColor = MUTED;
      const tone = col.tone?.(m.row);
      if (tone) cell.styles.textColor = TONE_COLORS[tone];
      const bold = typeof col.bold === "function" ? col.bold(m.row) : col.bold;
      if (bold) cell.styles.fontStyle = "bold";
    },

    willDrawCell: ({ cell, column, row, section: part, doc }) => {
      const page = doc.getCurrentPageInfo().pageNumber;
      const b = bounds.get(page);
      bounds.set(page, {
        top: Math.min(b?.top ?? cell.y, cell.y),
        bottom: Math.max(b?.bottom ?? cell.y + cell.height, cell.y + cell.height),
      });
      if (part === "head" && column.index === 0) {
        doc.setFillColor(HEAD);
        doc.roundedRect(MARGIN, cell.y, contentW, cell.height, RADIUS, RADIUS, "F");
        doc.rect(MARGIN, cell.y + RADIUS, contentW, cell.height - RADIUS, "F");
      }
      const m = meta[row.index];
      if (part === "body" && m?.kind === "data") {
        const col = columns[column.index];
        if (col.sub?.(m.row) || col.unit?.(m.row)) cell.text = [];
      }
    },

    didDrawCell: ({ cell, column, row, section: part, doc }) => {
      if (part !== "body") return;
      const m = meta[row.index];
      const midY = cell.y + cell.height / 2;

      if (m?.kind === "group" && column.index === 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(MUTED);
        doc.text(clean(m.right), cell.x + cell.width - 4, midY, { align: "right", baseline: "middle" });
        return;
      }
      if (m?.kind !== "data") return;
      const col = columns[column.index];
      const sub = col.sub?.(m.row);
      const unit = col.unit?.(m.row);
      if (!sub && !unit) return;

      const align = alignOf(column.index);
      const tone = col.tone?.(m.row);
      const bold = typeof col.bold === "function" ? col.bold(m.row) : col.bold;
      const main = clean(col.value(m.row));
      const innerW = cell.width - 8;

      const xFor = (w: number) =>
        align === "left" ? cell.x + 4 : align === "right" ? cell.x + cell.width - 4 - w : cell.x + (cell.width - w) / 2;

      // Unit width first, so the value can wrap beside it.
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      const unitW = unit ? 1.3 + doc.getTextWidth(unit) : 0;
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(10);
      const mainLines = doc.splitTextToSize(main, innerW - unitW) as string[];

      // Centre the whole block (value lines + optional grey line) vertically.
      const LINE = 4.3;
      const SUB = 3.7;
      const blockH = mainLines.length * LINE + (sub ? SUB : 0);
      let lineY = midY - blockH / 2 + LINE / 2;

      doc.setTextColor(tone ? TONE_COLORS[tone] : col.muted ? MUTED : INK);
      mainLines.forEach((line, i) => {
        const isLast = i === mainLines.length - 1;
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(10);
        const w = doc.getTextWidth(line);
        const x = xFor(w + (isLast ? unitW : 0));
        doc.setTextColor(tone ? TONE_COLORS[tone] : col.muted ? MUTED : INK);
        doc.text(line, x, lineY, { baseline: "middle" });
        if (isLast && unit) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(MUTED);
          doc.text(unit, x + w + 1.3, lineY, { baseline: "middle" });
        }
        lineY += LINE;
      });

      if (sub) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(MUTED);
        const subText = doc.splitTextToSize(clean(sub), innerW)[0] as string;
        doc.text(subText, xFor(doc.getTextWidth(subText)), lineY - LINE / 2 + SUB / 2 + 0.3, { baseline: "middle" });
      }
    },
  });

  // Rounded outline around this table on each page it touched.
  const lastPage = pdf.getNumberOfPages();
  bounds.forEach((b, page) => {
    pdf.setPage(page);
    pdf.setDrawColor(BORDER);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(MARGIN, b.top, contentW, b.bottom - b.top, RADIUS, RADIUS, "S");
  });
  pdf.setPage(lastPage);

  const finalY = (pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
  return finalY ?? y;
}
