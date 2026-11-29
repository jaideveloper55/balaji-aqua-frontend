import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  parseDayClosingReport,
  mapClosingCustomers,
} from "../src/modules/billing/utils/dayClosing.ts";
import DayClosingCustomers from "../src/modules/billing/components/DayClosingCustomers.tsx";
import ThermalReceipt from "../src/modules/billing/components/ThermalReceipt.tsx";

function report(remaining = 1870) {
  const totals = {
    invoiceCount: 1,
    totalBilled: 300,
    cash: 300,
    upi: 0,
    card: 0,
    bank: 0,
    totalCollected: 300,
    creditSales: 0,
    oldBalance: 1870,
    newBalance: remaining,
    adjustments: 0,
  };
  return {
    period: {
      from: "2026-11-24",
      to: "2026-11-24",
      isRange: false,
      allTime: false,
    },
    date: "2026-11-24",
    invoices: { count: 1, totalBilled: 300, totalPending: 0 },
    payments: { CASH: 300, UPI: 0, CARD: 0, BANK_TRANSFER: 0, total: 300 },
    creditSales: 0,
    customerTotals: { ...totals },
    customerWiseSales: [
      {
        ...totals,
        id: "deva-id",
        customerId: "deva-id",
        customerName: "deva",
        customerCode: "CUS-008",
        isWalkIn: false,
      },
    ],
  };
}

test("A paid new bill preserves carried account dues in the closing view", () => {
  const response = parseDayClosingReport(report());
  const [row] = mapClosingCustomers(response);
  assert.equal(row.previousOutstanding, 1870);
  assert.equal(row.newOutstanding, 1870);
  assert.equal(row.creditAmount, 0);
  assert.equal(row.totalAmount, 300);
  assert.equal(row.collectedAmount, 300);
  const html = renderToStaticMarkup(
    React.createElement(DayClosingCustomers, {
      rows: [row],
      totals: response.customerTotals,
    }),
  );
  assert.match(html, /Opening due/);
  assert.match(html, /Closing due/);
  assert.match(html, /₹1,870/);
  assert.match(html, /CUS-008/);
  assert.doesNotMatch(html, /Cleared/);
});

test("Missing closing balances fail visibly instead of becoming zero", () => {
  const missing = report();
  delete missing.customerWiseSales[0].oldBalance;
  assert.throws(
    () => parseDayClosingReport(missing),
    /Closing balances are unavailable/,
  );
  const oldSummary = {
    invoices: { count: 1, totalBilled: 300 },
    payments: { total: 300 },
  };
  assert.throws(
    () => parseDayClosingReport(oldSummary),
    /Closing balances are unavailable/,
  );
  const invalid = report();
  invalid.customerTotals.newBalance = Number.NaN;
  assert.throws(() => parseDayClosingReport(invalid));
});

test("Actual zero balances stay zero and show Cleared", () => {
  const response = parseDayClosingReport(report(0));
  const rows = mapClosingCustomers(response);
  assert.equal(rows[0].newOutstanding, 0);
  const html = renderToStaticMarkup(
    React.createElement(DayClosingCustomers, {
      rows,
      totals: response.customerTotals,
    }),
  );
  assert.match(html, /Cleared/);
  assert.match(html, /₹0/);
});

test("Credit balances, account adjustments and collection-only customers remain visible", () => {
  const response = report(-50);
  Object.assign(response.customerWiseSales[0], {
    invoiceCount: 0,
    totalBilled: 0,
    adjustments: -20,
  });
  const html = renderToStaticMarkup(
    React.createElement(DayClosingCustomers, {
      rows: mapClosingCustomers(response),
      totals: response.customerTotals,
    }),
  );
  assert.match(html, /₹50 credit/);
  assert.match(html, /Adjustments/);
  assert.match(html, /Collection only/);
});

test("Customers with identical names keep separate database identities", () => {
  const response = report();
  response.customerWiseSales.push({
    ...response.customerWiseSales[0],
    id: "deva-other-id",
    customerId: "deva-other-id",
    oldBalance: 50,
    newBalance: 50,
  });
  const rows = mapClosingCustomers(response);
  assert.deepEqual(
    rows.map((row) => row.id),
    ["deva-id", "deva-other-id"],
  );
  assert.deepEqual(
    rows.map((row) => row.previousOutstanding),
    [1870, 50],
  );
});

test("Receipt distinguishes the paid bill from the remaining customer account due", () => {
  const invoice = {
    invoiceNo: "INV-20261124-001",
    customerName: "deva",
    items: [],
    subtotal: 300,
    gst: 0,
    discount: 0,
    grandTotal: 300,
    paidAmount: 300,
    balanceAmount: 0,
    previousOutstanding: 1870,
    outstandingAfter: 1870,
    totalReceived: 300,
    invoiceDate: "2026-11-24",
    createdAt: "2026-11-24T10:00:00Z",
  };
  const html = renderToStaticMarkup(
    React.createElement(ThermalReceipt, { invoice }),
  );
  assert.match(html, /Previous Due:/);
  assert.match(html, /Remaining Account Due:/);
  assert.match(html, /1870\.00/);
  const cleared = renderToStaticMarkup(
    React.createElement(ThermalReceipt, {
      invoice: { ...invoice, outstandingAfter: 0 },
    }),
  );
  assert.match(cleared, /Remaining Account Due:<\/span><span>0\.00/);
});
