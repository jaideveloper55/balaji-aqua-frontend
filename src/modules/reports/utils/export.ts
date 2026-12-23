/**
 * Export utilities.
 * - CSV: native, zero deps
 * - Excel: requires `npm i xlsx` (dynamic import — won't break if missing)
 * - PDF: shared report layout (src/lib/pdf/reportPdf.ts)
 */

import { message } from "antd";
import { downloadReportPdf, plural, reportSection } from "../../../lib/pdf/reportPdf";

export interface ExportColumn {
  key: string;
  label: string;
}

export interface ExportPayload {
  filename: string;
  title: string;
  columns: ExportColumn[];
  rows: Record<string, any>[];
  meta?: { label: string; value: string }[];
}

/* ---------- CSV (zero dep) ---------- */
export const exportToCSV = (payload: ExportPayload) => {
  const { filename, columns, rows } = payload;
  const header = columns.map((c) => `"${c.label}"`).join(",");
  const body = rows
    .map((r) =>
      columns
        .map((c) => {
          const v = r[c.key] ?? "";
          return typeof v === "string"
            ? `"${v.replace(/"/g, '""')}"`
            : String(v);
        })
        .join(",")
    )
    .join("\n");
  triggerDownload(
    `${header}\n${body}`,
    `${filename}.csv`,
    "text/csv;charset=utf-8;"
  );
};

/* ---------- Excel (optional dep) ---------- */
export const exportToExcel = async (payload: ExportPayload) => {
  try {
    const XLSX: any = await import(/* @vite-ignore */ "xlsx");
    const { filename, columns, rows, title, meta } = payload;

    const sheetData: any[][] = [[title]];
    if (meta?.length) {
      meta.forEach((m) => sheetData.push([m.label, m.value]));
      sheetData.push([]);
    }
    sheetData.push(columns.map((c) => c.label));
    rows.forEach((r) => sheetData.push(columns.map((c) => r[c.key] ?? "")));

    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    ws["!cols"] = columns.map((c) => ({ wch: Math.max(c.label.length, 14) }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `${filename}.xlsx`);
  } catch (e) {
    message.info("Excel export needs `xlsx` package. Falling back to CSV.");
    exportToCSV(payload);
  }
};

/* ---------- PDF (shared report layout: src/lib/pdf/reportPdf.ts) ---------- */
export const exportToPDF = async (payload: ExportPayload) => {
  const { filename, columns, rows, title, meta } = payload;
  // A "section" column becomes shaded group headings instead of a repeated cell.
  const grouped = columns.some((c) => c.key === "section");
  const shown = grouped ? columns.filter((c) => c.key !== "section") : columns;

  await downloadReportPdf({
    title,
    documentLabel: "Business report",
    subtitle: [...(meta ?? []).map((m) => `${m.label}: ${m.value}`), plural(rows.length, "row")].join("  ·  "),
    sections: [
      reportSection<Record<string, unknown>>({
        columns: shown.map((c) => ({ key: c.key, header: c.label, value: (r) => r[c.key] as string })),
        rows,
        groupBy: grouped ? (r) => String(r.section ?? "Other") : undefined,
        groupOrder: "input",
        groupSummary: (group) => plural(group.length, "row"),
        emptyText: "Nothing to export for the selected sections.",
      }),
    ],
    fileName: filename,
  });
};


const triggerDownload = (content: string, filename: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const exportData = (
  format: "csv" | "excel" | "pdf",
  payload: ExportPayload
) => {
  if (format === "csv") return exportToCSV(payload);
  if (format === "excel") return exportToExcel(payload);
  if (format === "pdf") return exportToPDF(payload);
};
