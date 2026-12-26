import type {
  DayClosingResponse,
  ClosingCustomerView,
  ClosingTotals,
} from "../types/dayClosing";

export const emptyClosingTotals: ClosingTotals = {
  invoiceCount: 0,
  totalBilled: 0,
  cash: 0,
  upi: 0,
  card: 0,
  bank: 0,
  totalCollected: 0,
  creditSales: 0,
  oldBalance: 0,
  newBalance: 0,
  adjustments: 0,
};

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function parseDayClosingReport(value: unknown): DayClosingResponse {
  const invalid = () =>
    new Error(
      "Closing balances are unavailable. Please retry loading the report.",
    );
  if (
    !record(value) ||
    !Array.isArray(value.customerWiseSales) ||
    !record(value.customerTotals) ||
    !record(value.period) ||
    typeof value.period.from !== "string" ||
    typeof value.period.to !== "string" ||
    !record(value.invoices) ||
    !finite(value.invoices.count) ||
    !finite(value.invoices.totalBilled) ||
    !record(value.payments) ||
    !finite(value.payments.total) ||
    !finite(value.creditSales)
  )
    throw invalid();
  const keys = Object.keys(emptyClosingTotals);
  if (
    !keys.every((key) =>
      finite((value.customerTotals as Record<string, unknown>)[key]),
    )
  )
    throw invalid();
  for (const row of value.customerWiseSales) {
    if (
      !record(row) ||
      typeof row.id !== "string" ||
      typeof row.customerName !== "string" ||
      !keys.every((key) => finite(row[key]))
    )
      throw invalid();
  }
  return value as unknown as DayClosingResponse;
}

export function mapClosingCustomers(
  report: DayClosingResponse,
): ClosingCustomerView[] {
  return report.customerWiseSales.map((row) => ({
    id: row.id,
    name: row.customerName,
    customerCode: row.customerCode,
    totalAmount: row.totalBilled,
    cashAmount: row.cash,
    upiAmount: row.upi,
    bankAmount: row.bank,
    cardAmount: row.card,
    collectedAmount: row.totalCollected,
    creditAmount: row.creditSales,
    invoiceCount: row.invoiceCount,
    previousOutstanding: row.oldBalance,
    newOutstanding: row.newBalance,
    adjustments: row.adjustments,
    deliveryOrderNos: row.deliveryOrderNos,
  }));
}

export const closingMoney = (amount: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

export const closingBalance = (amount: number): string =>
  amount < 0
    ? closingMoney(Math.abs(amount)) + " credit"
    : closingMoney(amount);
