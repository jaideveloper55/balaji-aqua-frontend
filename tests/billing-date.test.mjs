import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getKolkataDate, getYesterday, validateBillDate, formatBillDate, getInvoiceDates } from "../src/modules/billing/utils/billDate.ts";
import ThermalReceipt from "../src/modules/billing/components/ThermalReceipt.tsx";

test("Today follows Kolkata midnight regardless of browser timezone", () => {
  assert.equal(getKolkataDate(new Date("2026-11-23T18:29:59Z")), "2026-11-23");
  assert.equal(getKolkataDate(new Date("2026-11-23T18:30:00Z")), "2026-11-24");
});

test("Yesterday crosses month, year and leap-day boundaries", () => {
  for (const [today, expected] of [["2026-11-24", "2026-11-23"], ["2026-01-01", "2025-12-31"], ["2026-03-01", "2026-02-28"], ["2024-03-01", "2024-02-29"]]) {
    assert.equal(getYesterday(today), expected);
  }
});

test("Today and custom past dates validate; future and invalid dates fail", () => {
  for (const value of ["2026-11-24", "2026-11-23", "2020-01-01", "2024-02-29"]) {
    assert.equal(validateBillDate(value, "2026-11-24"), "");
  }
  for (const value of ["", "2026-2-01", "2026-02-29", "2026-04-31", "2026-13-01", "garbage", "0000-01-01", "2026-11-24T00:00:00Z"]) {
    assert.match(validateBillDate(value, "2026-11-24"), /valid bill date/);
  }
  assert.match(validateBillDate("2026-11-25", "2026-11-24"), /cannot be after today/);
});

test("Formatting preserves calendar dates and handles timestamps in Kolkata", () => {
  assert.equal(formatBillDate("2026-11-23"), "23 Nov 2026");
  assert.equal(formatBillDate("2026-12-31T20:00:00Z"), "01 Jan 2027");
  assert.equal(formatBillDate("invalid"), "—");
});

test("Invoice mapping keeps backend bill date separate from recorded timestamp", () => {
  const dates = getInvoiceDates({ invoiceDate: "2026-11-23", createdAt: "2026-11-24T10:00:00Z" });
  assert.equal(dates.date, "23 Nov 2026");
  assert.equal(dates.dateRaw, "2026-11-23");
  assert.equal(dates.createdAt, "2026-11-24T10:00:00Z");
  assert.equal(getInvoiceDates({ createdAt: "2026-11-24T10:00:00Z" }).date, "24 Nov 2026");
});

test("Receipt prints backend bill date and a distinct Recorded on date", () => {
  const html = renderToStaticMarkup(React.createElement(ThermalReceipt, {
    invoice: {
      invoiceNo: "TEST-001", customerName: "Test", items: [], subtotal: 0, gst: 0,
      discount: 0, grandTotal: 0, paidAmount: 0, balanceAmount: 0,
      invoiceDate: "2026-11-23", createdAt: "2026-11-24T10:00:00Z",
      date: "WRONG CLIENT DATE", time: "WRONG CLIENT TIME",
    },
  }));
  assert.match(html, /Bill date:<\/span><span>23 Nov 2026/);
  assert.match(html, /Recorded on:<\/span><span>24 Nov 2026/);
  assert.doesNotMatch(html, /WRONG CLIENT/);
});
