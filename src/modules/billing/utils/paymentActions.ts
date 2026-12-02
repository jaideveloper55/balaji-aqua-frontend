import { getKolkataDate } from "./billDate";

export function validatePaymentAmount(value: string): true | string {
  return /^\d+(\.\d{1,2})?$/.test(value.trim()) &&
    Number.isFinite(Number(value)) && Number(value) > 0 &&
    Number(value) <= Number.MAX_SAFE_INTEGER / 100
    ? true
    : "Enter an amount greater than ₹0 with up to 2 decimal places.";
}

export function validatePaymentDate(value: string): true | string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && value >= "0001-01-01") {
    const date = new Date(`${value}T12:00:00+05:30`);
    if (!Number.isNaN(date.getTime()) && getKolkataDate(date) === value) return true;
  }
  return "Enter a valid payment date.";
}

/** Handles both Axios errors and the unwrapped errors from authAxios. */
export function paymentApiMessage(value: unknown, fallback: string): string {
  if (typeof value !== "object" || value === null) return fallback;
  const data = value as { message?: unknown; response?: { data?: unknown } };
  if (data.response?.data) return paymentApiMessage(data.response.data, fallback);
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  if (Array.isArray(data.message)) {
    const messages = data.message.filter((item): item is string => typeof item === "string" && !!item.trim());
    if (messages.length) return messages.join(". ");
  }
  return fallback;
}

interface PaymentSummary {
  CASH?: number;
  UPI?: number;
  BANK_TRANSFER?: number;
  CARD?: number;
  total?: number;
  count?: number;
}

/** Cards use complete API period totals, never a paginated historical list. */
export function getPaymentSummary(data?: { summary?: PaymentSummary; todaySummary?: PaymentSummary }) {
  const summary = data?.summary ?? data?.todaySummary;
  return {
    cash: summary?.CASH ?? 0,
    upi: summary?.UPI ?? 0,
    bank: summary?.BANK_TRANSFER ?? 0,
    total: summary?.total ?? 0,
    count: summary?.count ?? 0,
  };
}
