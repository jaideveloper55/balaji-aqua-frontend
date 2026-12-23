import * as XLSX from "xlsx";
import dayjs from "dayjs";
import {
  downloadReportPdf,
  fmtMoney,
  fmtNumber,
  plural,
  reportSection,
  type ReportOptions,
  type Tone,
} from "../../../lib/pdf/reportPdf";
import {
  getExpensesApi,
  getCategoriesApi,
  getVendorsApi,
  getPettyCashTransactionsApi,
} from "../api/Expenses.api";

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const fmtDate = (d: string | Date) => dayjs(d).format("DD MMM YYYY");

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT PARAMS
// ─────────────────────────────────────────────────────────────────────────────
export type ReportType =
  | "expense_summary"
  | "category_report"
  | "vendor_report"
  | "petty_cash";

export type ExportFormat = "pdf" | "excel";

interface ExportParams {
  reportType: ReportType;
  format: ExportFormat;
  fromDate: string; // "YYYY-MM-DD"
  toDate: string;
  companyName: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// FETCH DATA — pulls from your existing API endpoints
// ─────────────────────────────────────────────────────────────────────────────
async function fetchReportData(params: ExportParams) {
  const { reportType, fromDate, toDate } = params;

  switch (reportType) {
    case "expense_summary": {
      // Get ALL expenses in date range (limit: 10000 to fetch everything)
      const res = await getExpensesApi({
        dateFrom: fromDate,
        dateTo: toDate,
        page: 1,
        limit: 10000,
        sortBy: "date",
        sortOrder: "desc",
      });
      return res.data.data ?? [];
    }

    case "category_report": {
      const res = await getCategoriesApi({});
      return res.data ?? [];
    }

    case "vendor_report": {
      const res = await getVendorsApi({});
      return res.data ?? [];
    }

    case "petty_cash": {
      const res = await getPettyCashTransactionsApi({});
      return res.data ?? [];
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF EXPORT — shared report layout (src/lib/pdf/reportPdf.ts)
// ─────────────────────────────────────────────────────────────────────────────
type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v ?? 0) || 0;
const str = (v: unknown) => (v == null || v === "" ? "-" : String(v));
const titleCase = (v: unknown) =>
  str(v) === "-" ? "-" : str(v).toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const statusTone = (v: unknown): Tone => {
  const s = str(v).toUpperCase();
  if (["PAID", "APPROVED", "COMPLETED", "ACTIVE"].includes(s)) return "success";
  if (["PENDING", "PARTIAL", "DRAFT"].includes(s)) return "warning";
  if (["REJECTED", "CANCELLED", "OVERDUE", "INACTIVE"].includes(s)) return "danger";
  return "neutral";
};

function expensePdfOptions(data: Row[], params: ExportParams): ReportOptions {
  const period = `${fmtDate(params.fromDate)} to ${fmtDate(params.toDate)}`;
  const base = {
    company: params.companyName,
    documentLabel: "Expense report",
    fileName: `${params.reportType}_${dayjs(params.fromDate).format("YYYYMMDD")}_${dayjs(params.toDate).format("YYYYMMDD")}`,
  };

  switch (params.reportType) {
    case "expense_summary": {
      const total = data.reduce((s, e) => s + num(e.amount), 0);
      const gst = data.reduce((s, e) => s + num(e.gstAmount), 0);
      const categories = new Set(data.map((e) => str(e.categoryName)));
      return {
        ...base,
        title: "Expense summary",
        subtitle: `Period: ${period}  ·  ${plural(data.length, "expense")}  ·  amounts in Rs.`,
        kpis: [
          { label: "Total spent", value: fmtMoney(total), tone: "danger" },
          { label: "Expenses", value: fmtNumber(data.length) },
          { label: "GST paid", value: fmtMoney(gst) },
          { label: "Categories", value: fmtNumber(categories.size) },
          { label: "Average expense", value: fmtMoney(data.length ? Math.round(total / data.length) : 0) },
        ],
        sections: [reportSection<Row>({
          columns: [
            { key: "date", header: "Date", width: 28, value: (e) => fmtDate(e.date as string), sub: (e) => str(e.expenseNo) },
            { key: "vendor", header: "Vendor", width: 40, align: "left", value: (e) => str(e.vendorName) },
            { key: "desc", header: "Description", width: 58, align: "left", muted: true, value: (e) => str(e.description) },
            { key: "category", header: "Category", width: 34, value: (e) => str(e.categoryName) },
            { key: "mode", header: "Payment", width: 26, value: (e) => titleCase(e.paymentMode) },
            { key: "status", header: "Status", width: 24, bold: true, value: (e) => titleCase(e.status), tone: (e) => statusTone(e.status) },
            { key: "gst", header: "GST", width: 22, muted: true, value: (e) => fmtNumber(num(e.gstAmount)) },
            { key: "amount", header: "Amount", width: 28, bold: true, value: (e) => fmtNumber(num(e.amount)), tone: () => "ink" },
          ],
          rows: data,
          total: { label: `Total  ·  ${plural(data.length, "expense")}`, values: { gst: fmtMoney(gst), amount: fmtMoney(total) } },
        })],
      };
    }

    case "category_report": {
      const budget = data.reduce((s, c) => s + num(c.monthlyBudget), 0);
      const spent = data.reduce((s, c) => s + num(c.spentThisMonth), 0);
      const over = data.filter((c) => num(c.percentUsed) > 100).length;
      return {
        ...base,
        title: "Expense categories",
        subtitle: `This month's budget vs. spend  ·  ${plural(data.length, "category", "categories")}  ·  amounts in Rs.`,
        kpis: [
          { label: "Total budget", value: fmtMoney(budget) },
          { label: "Spent", value: fmtMoney(spent), tone: spent > budget && budget > 0 ? "danger" : undefined },
          { label: "Remaining", value: fmtMoney(budget - spent), tone: budget - spent < 0 ? "danger" : "success" },
          { label: "Over budget", value: fmtNumber(over), tone: over ? "danger" : undefined },
        ],
        sections: [reportSection<Row>({
          columns: [
            { key: "name", header: "Category", width: 70, value: (c) => str(c.name) },
            { key: "budget", header: "Budget", width: 38, value: (c) => fmtNumber(num(c.monthlyBudget)) },
            { key: "spent", header: "Spent", width: 38, bold: true, value: (c) => fmtNumber(num(c.spentThisMonth)), tone: () => "ink" },
            { key: "left", header: "Remaining", width: 38, value: (c) => fmtNumber(num(c.budgetRemaining)), tone: (c) => (num(c.budgetRemaining) < 0 ? "danger" : undefined) },
            {
              key: "used", header: "% Used", width: 30, bold: true, value: (c) => `${num(c.percentUsed)}%`,
              tone: (c) => (num(c.percentUsed) > 100 ? "danger" : num(c.percentUsed) >= 80 ? "warning" : "success"),
            },
            { key: "txns", header: "Transactions", width: 31, muted: true, value: (c) => fmtNumber(num(c.transactions)) },
          ],
          rows: data,
          total: { label: "Total", values: { budget: fmtMoney(budget), spent: fmtMoney(spent), left: fmtMoney(budget - spent) } },
        })],
      };
    }

    case "vendor_report": {
      const paid = data.reduce((s, v) => s + num(v.totalPaidYTD), 0);
      const due = data.reduce((s, v) => s + num(v.openingOutstanding), 0);
      return {
        ...base,
        title: "Vendor report",
        subtitle: `${plural(data.length, "vendor")}  ·  paid this year and still outstanding  ·  amounts in Rs.`,
        kpis: [
          { label: "Vendors", value: fmtNumber(data.length) },
          { label: "Paid this year", value: fmtMoney(paid), tone: "success" },
          { label: "Outstanding", value: fmtMoney(due), tone: due > 0 ? "danger" : undefined },
          { label: "With dues", value: fmtNumber(data.filter((v) => num(v.openingOutstanding) > 0).length) },
        ],
        sections: [reportSection<Row>({
          columns: [
            { key: "name", header: "Vendor", width: 62, value: (v) => str(v.name), sub: (v) => (v.gstin ? `GSTIN ${str(v.gstin)}` : "") },
            { key: "category", header: "Category", width: 40, muted: true, value: (v) => str(v.category) },
            { key: "phone", header: "Phone", width: 36, value: (v) => str(v.phone) },
            { key: "paid", header: "Paid YTD", width: 38, bold: true, value: (v) => fmtNumber(num(v.totalPaidYTD)), tone: () => "ink" },
            { key: "due", header: "Outstanding", width: 38, bold: true, value: (v) => fmtNumber(num(v.openingOutstanding)), tone: (v) => (num(v.openingOutstanding) > 0 ? "danger" : "muted") },
            { key: "txns", header: "Transactions", width: 31, muted: true, value: (v) => fmtNumber(num(v.transactions)) },
          ],
          rows: data,
          total: { label: `Total  ·  ${plural(data.length, "vendor")}`, values: { paid: fmtMoney(paid), due: fmtMoney(due) } },
        })],
      };
    }

    case "petty_cash": {
      const cashIn = data.filter((t) => t.direction === "IN").reduce((s, t) => s + num(t.amount), 0);
      const cashOut = data.filter((t) => t.direction !== "IN").reduce((s, t) => s + num(t.amount), 0);
      const closing = data.length ? num(data[0].balanceAfter) : 0;
      return {
        ...base,
        title: "Petty cash log",
        subtitle: `${plural(data.length, "transaction")}  ·  amounts in Rs.`,
        kpis: [
          { label: "Cash in", value: fmtMoney(cashIn), tone: "success" },
          { label: "Cash out", value: fmtMoney(cashOut), tone: "danger" },
          { label: "Net", value: fmtMoney(cashIn - cashOut), tone: cashIn - cashOut < 0 ? "danger" : "success" },
          { label: "Latest balance", value: fmtMoney(closing) },
        ],
        sections: [reportSection<Row>({
          columns: [
            { key: "date", header: "Date", width: 32, value: (t) => dayjs(t.txnDate as string).format("DD MMM YYYY"), sub: (t) => dayjs(t.txnDate as string).format("h:mm a") },
            { key: "no", header: "Txn no", width: 32, muted: true, value: (t) => str(t.txnNo) },
            { key: "desc", header: "Description", width: 70, align: "left", value: (t) => str(t.description) },
            { key: "by", header: "Handled by", width: 36, muted: true, value: (t) => str(t.handledByName) },
            {
              key: "amount", header: "Amount", width: 34, bold: true,
              value: (t) => `${t.direction === "IN" ? "+" : "-"} ${fmtNumber(num(t.amount))}`,
              tone: (t) => (t.direction === "IN" ? "success" : "danger"),
            },
            { key: "balance", header: "Balance after", width: 34, value: (t) => fmtNumber(num(t.balanceAfter)), tone: () => "ink" },
          ],
          rows: data,
          total: { label: "Net movement", values: { amount: fmtMoney(cashIn - cashOut) } },
        })],
      };
    }
  }
}

const exportPDF = (data: Row[], params: ExportParams) => downloadReportPdf(expensePdfOptions(data, params));

// ─────────────────────────────────────────────────────────────────────────────
// EXCEL EXPORT
// ─────────────────────────────────────────────────────────────────────────────
function exportExcel(data: any[], params: ExportParams) {
  let rows: any[] = [];

  switch (params.reportType) {
    case "expense_summary":
      rows = data.map((e) => ({
        Date: fmtDate(e.date),
        "Expense No": e.expenseNo,
        Vendor: e.vendorName,
        Description: e.description,
        Category: e.categoryName,
        "Payment Mode": e.paymentMode,
        Status: e.status,
        "GST Amount (₹)": Number(e.gstAmount ?? 0),
        "Amount (₹)": Number(e.amount ?? 0),
      }));
      break;

    case "category_report":
      rows = data.map((c: any) => ({
        Category: c.name,
        "Monthly Budget": Number(c.monthlyBudget ?? 0),
        "Spent This Month": Number(c.spentThisMonth ?? 0),
        "Budget Remaining": Number(c.budgetRemaining ?? 0),
        "Percent Used": `${c.percentUsed ?? 0}%`,
        Transactions: c.transactions ?? 0,
      }));
      break;

    case "vendor_report":
      rows = data.map((v: any) => ({
        Vendor: v.name,
        Category: v.category,
        Phone: v.phone,
        Email: v.email ?? "",
        GSTIN: v.gstin ?? "",
        "Paid YTD": Number(v.totalPaidYTD ?? 0),
        Outstanding: Number(v.openingOutstanding ?? 0),
        Transactions: v.transactions ?? 0,
      }));
      break;

    case "petty_cash":
      rows = data.map((t: any) => ({
        Date: dayjs(t.txnDate).format("DD MMM YYYY, HH:mm"),
        "Txn No": t.txnNo,
        Direction: t.direction,
        Description: t.description,
        "Handled By": t.handledByName ?? "",
        Amount: Number(t.amount),
        "Balance After": Number(t.balanceAfter),
      }));
      break;
  }

  // Create workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);

  // Auto-size columns based on header length
  const headers = Object.keys(rows[0] ?? {});
  const colWidths = headers.map((h) => ({
    wch: Math.max(h.length + 2, 12),
  }));
  ws["!cols"] = colWidths;

  // Add metadata sheet (report info)
  const metaSheet = XLSX.utils.aoa_to_sheet([
    ["Report Details"],
    ["Company", params.companyName],
    ["Report", params.reportType.replace(/_/g, " ").toUpperCase()],
    ["Date Range", `${fmtDate(params.fromDate)} — ${fmtDate(params.toDate)}`],
    ["Generated", dayjs().format("DD MMM YYYY, HH:mm")],
    ["Total Rows", rows.length],
  ]);
  metaSheet["!cols"] = [{ wch: 18 }, { wch: 40 }];

  XLSX.utils.book_append_sheet(wb, metaSheet, "Info");
  XLSX.utils.book_append_sheet(wb, ws, "Data");

  // Save file
  const filename = `${params.reportType}_${dayjs(params.fromDate).format(
    "YYYYMMDD"
  )}_${dayjs(params.toDate).format("YYYYMMDD")}.xlsx`;
  XLSX.writeFile(wb, filename);
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN EXPORT FUNCTION — called by the drawer
// ─────────────────────────────────────────────────────────────────────────────
export async function exportExpenseReport(params: ExportParams) {
  const data = await fetchReportData(params);

  if (!data || data.length === 0) {
    throw new Error("No data available for the selected date range");
  }

  if (params.format === "pdf") {
    await exportPDF(data as Row[], params);
  } else {
    exportExcel(data, params);
  }

  return { success: true, rowCount: data.length };
}
