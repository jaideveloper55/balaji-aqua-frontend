const BUSINESS_TIME_ZONE = "Asia/Kolkata";

/** Calendar dates stay as YYYY-MM-DD; never serialize local midnight as UTC. */
export function getKolkataDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year").padStart(4, "0")}-${part("month")}-${part("day")}`;
}

export function getYesterday(today: string): string {
  const date = new Date(`${today}T12:00:00+05:30`);
  return getKolkataDate(new Date(date.getTime() - 86_400_000));
}

export function validateBillDate(value: string, today = getKolkataDate()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "Enter a valid bill date (YYYY-MM-DD).";
  }
  const date = new Date(`${value}T12:00:00+05:30`);
  if (value < "0001-01-01" || Number.isNaN(date.getTime()) || getKolkataDate(date) !== value) {
    return "Enter a valid bill date (YYYY-MM-DD).";
  }
  return value > today ? "Bill date cannot be after today in Asia/Kolkata." : "";
}

export function formatBillDate(value: string): string {
  if (!value) return "—";
  // Date-only values have no time or timezone. Timestamps use the business timezone.
  const date = new Date(value.length === 10 ? `${value}T12:00:00+05:30` : value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatRecordedOn(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${formatBillDate(value)} · ${date.toLocaleTimeString("en-IN", {
    timeZone: BUSINESS_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  })} IST`;
}

export function getInvoiceDates(invoice: { invoiceDate?: string; createdAt?: string }) {
  const billDate = invoice.invoiceDate ?? invoice.createdAt ?? "";
  return {
    invoiceDate: invoice.invoiceDate,
    createdAt: invoice.createdAt,
    dateRaw: billDate || null,
    date: formatBillDate(billDate),
    // Retained for existing consumers; bill-date displays must not imply a bill time.
    time: invoice.createdAt
      ? new Date(invoice.createdAt).toLocaleTimeString("en-IN", {
          timeZone: BUSINESS_TIME_ZONE, hour: "2-digit", minute: "2-digit",
        })
      : "",
  };
}

/** Payment dates are calendar dates; the recorded time comes only from createdAt. */
export function getPaymentDates(payment: { paymentDate?: string | null; createdAt?: string | null }) {
  const paymentDateRaw = payment.paymentDate ?? payment.createdAt ?? "";
  const paymentDate = new Date(paymentDateRaw.length === 10
    ? `${paymentDateRaw}T12:00:00+05:30` : paymentDateRaw);
  const recorded = payment.createdAt && /[T ]\d{2}:\d{2}/.test(payment.createdAt)
    ? new Date(payment.createdAt) : null;
  const hasRecordedTime = recorded !== null && !Number.isNaN(recorded.getTime());
  return {
    paymentDateRaw,
    createdAt: payment.createdAt ?? undefined,
    date: Number.isNaN(paymentDate.getTime()) ? "—" : paymentDate.toLocaleDateString("en-IN", {
      timeZone: BUSINESS_TIME_ZONE,
    }),
    time: hasRecordedTime ? recorded.toLocaleTimeString("en-IN", {
      timeZone: BUSINESS_TIME_ZONE, hour: "2-digit", minute: "2-digit",
    }) : "",
    recordedOn: hasRecordedTime ? formatRecordedOn(payment.createdAt) : "",
  };
}
