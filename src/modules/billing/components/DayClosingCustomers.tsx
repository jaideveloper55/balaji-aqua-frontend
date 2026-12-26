import React from "react";
import DeliveryTag from "./DeliveryTag";
import type { ClosingCustomerView, ClosingTotals } from "../types/dayClosing";
import { closingBalance, closingMoney } from "../utils/dayClosing";

interface Props {
  rows: ClosingCustomerView[];
  totals: ClosingTotals;
}

export default function DayClosingCustomers({ rows, totals }: Props) {
  const hasAdjustments = rows.some((row) => row.adjustments !== 0);
  return (
    <section aria-label="Customer balances" className="space-y-4">
      <div>
        <h2 className="text-[13px] font-semibold text-slate-900">
          Customer balances
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Opening due + bills − collections
          {hasAdjustments ? " + adjustments" : ""} = closing due
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3">
        <BalanceCard
          label="Opening due"
          value={closingBalance(totals.oldBalance)}
          helper="Before this period"
        />
        <BalanceCard
          label="Collected"
          value={closingMoney(totals.totalCollected)}
          helper="All payment methods"
        />
        <BalanceCard
          label="Closing due"
          value={closingBalance(totals.newBalance)}
          helper="After bills and collections"
          highlight={totals.newBalance > 0}
        />
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 print:overflow-visible">
        <table className="w-full min-w-[650px] text-[12px] tabular-nums">
          <caption className="sr-only">
            Customer sales, collections and carried balances for this period
          </caption>
          <thead className="bg-slate-50 text-[11px] text-slate-500">
            <tr>
              <Header left>Customer</Header>
              <Header>Bills</Header>
              <Header>Billed</Header>
              <Header>Collected</Header>
              <Header>Opening due</Header>
              {hasAdjustments && <Header>Adjustments</Header>}
              <Header>Closing due</Header>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const methods = [
                ["Cash", row.cashAmount],
                ["UPI", row.upiAmount],
                ["Card", row.cardAmount],
                ["Bank", row.bankAmount],
              ] as const;
              return (
                <tr key={row.id} className="align-top hover:bg-slate-50/60">
                  <td className="px-3 py-3">
                    <div className="font-medium text-slate-800">{row.name}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {row.customerCode ?? "Walk-in"}
                      {row.invoiceCount === 0 ? " · Collection only" : ""}
                    </div>
                    <DeliveryTag orderNos={row.deliveryOrderNos} />
                  </td>
                  <td className="px-3 py-3 text-right text-slate-500">
                    {row.invoiceCount}
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-slate-800">
                    {closingMoney(row.totalAmount)}
                    {row.creditAmount > 0 && (
                      <div className="mt-0.5 text-[10px] font-normal text-amber-700">
                        Credit {closingMoney(row.creditAmount)}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-emerald-700">
                    {closingMoney(row.collectedAmount)}
                    <div className="mt-0.5 text-[10px] font-normal text-slate-400">
                      {methods
                        .filter(([, amount]) => amount > 0)
                        .map(
                          ([label, amount]) =>
                            label + " " + closingMoney(amount),
                        )
                        .join(" · ")}
                    </div>
                  </td>
                  <td className="bg-amber-50/40 px-3 py-3 text-right font-medium text-slate-700">
                    {closingBalance(row.previousOutstanding)}
                  </td>
                  {hasAdjustments && (
                    <td className="px-3 py-3 text-right text-slate-600">
                      {closingMoney(row.adjustments)}
                    </td>
                  )}
                  <td
                    className={
                      "px-3 py-3 text-right font-semibold " +
                      (row.newOutstanding > 0
                        ? "bg-amber-50/60 text-amber-800"
                        : "text-emerald-700")
                    }
                  >
                    {closingBalance(row.newOutstanding)}
                    {row.newOutstanding === 0 && (
                      <div className="mt-0.5 text-[10px] font-normal">
                        Cleared
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={hasAdjustments ? 7 : 6}
                  className="px-3 py-8 text-center text-slate-500"
                >
                  No customer activity in this period.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
            <tr>
              <td className="px-3 py-3">Total</td>
              <td className="px-3 py-3 text-right">{totals.invoiceCount}</td>
              <td className="px-3 py-3 text-right">
                {closingMoney(totals.totalBilled)}
              </td>
              <td className="px-3 py-3 text-right text-emerald-700">
                {closingMoney(totals.totalCollected)}
              </td>
              <td className="px-3 py-3 text-right">
                {closingBalance(totals.oldBalance)}
              </td>
              {hasAdjustments && (
                <td className="px-3 py-3 text-right">
                  {closingMoney(totals.adjustments)}
                </td>
              )}
              <td className="px-3 py-3 text-right">
                {closingBalance(totals.newBalance)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-500">
        Includes previous dues for customers active in this period. Paying a new
        bill leaves any unpaid previous due on the account.
      </p>
    </section>
  );
}

function Header({
  children,
  left = false,
}: {
  children: React.ReactNode;
  left?: boolean;
}) {
  return (
    <th
      scope="col"
      className={
        "whitespace-nowrap px-3 py-2.5 font-medium " +
        (left ? "text-left" : "text-right")
      }
    >
      {children}
    </th>
  );
}

function BalanceCard({
  label,
  value,
  helper,
  highlight = false,
}: {
  label: string;
  value: string;
  helper: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        "rounded-xl border px-4 py-3 " +
        (highlight
          ? "border-amber-200 bg-amber-50/70"
          : "border-slate-200 bg-slate-50/70")
      }
    >
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
        {value}
      </p>
      <p className="mt-0.5 text-[10px] text-slate-400">{helper}</p>
    </div>
  );
}
