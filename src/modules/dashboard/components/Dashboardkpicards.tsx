import React from "react";
import { Skeleton } from "antd";
import {
  HiOutlineCurrencyRupee,
  HiOutlineReceiptTax,
  HiOutlineExclamationCircle,
  HiOutlineUsers,
} from "react-icons/hi";
import CustomStatCard from "../../../components/common/CustomStatCard";
import type { DashboardKpis } from "../types/Dashboard";

export type DashboardKPIs = DashboardKpis;

interface Props {
  data?: DashboardKpis;
  /** Readable period, e.g. "today", "on 12 Dec", "1 Dec – 7 Dec". */
  periodLabel: string;
  loading?: boolean;
}

const inr = (n: number) =>
  `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n ?? 0)}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const Dashboardkpicards: React.FC<Props> = ({ data, periodLabel, loading }) => {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 px-5 py-4">
            <Skeleton active avatar={{ shape: "square" }} paragraph={{ rows: 1 }} title={{ width: "60%" }} />
          </div>
        ))}
      </div>
    );
  }

  const collectRate =
    data.totalBilled > 0 ? Math.round((data.todayCollection / data.totalBilled) * 100) : null;

  const cards = [
    {
      key: "collection",
      icon: <HiOutlineCurrencyRupee size={22} />,
      label: "Collected",
      value: inr(data.todayCollection),
      color: "#059669",
      bg: "#ecfdf5",
      hint:
        collectRate === null
          ? `Payments received ${periodLabel}`
          : collectRate > 100
            ? `Includes old dues · ${periodLabel}`
            : `${collectRate}% of billed · ${periodLabel}`,
      tooltip: "Money actually received (cash, UPI, bank)",
    },
    {
      key: "billed",
      icon: <HiOutlineReceiptTax size={22} />,
      label: "Billed",
      value: inr(data.totalBilled),
      color: "var(--brand-primary)",
      bg: "var(--brand-soft)",
      hint: `${plural(data.todayInvoices, "invoice")} · ${periodLabel}`,
      tooltip: "Total of invoices raised",
    },
    {
      key: "outstanding",
      icon: <HiOutlineExclamationCircle size={22} />,
      label: "Outstanding",
      value: inr(data.totalOutstanding),
      color: "#d97706",
      bg: "#fffbeb",
      hint:
        data.customersWithDues > 0
          ? `${plural(data.customersWithDues, "customer")} owe you`
          : "Nobody owes you — all clear",
      tooltip: "Unpaid balance across all customers right now",
      alert: data.totalOutstanding > 0,
    },
    {
      key: "customers",
      icon: <HiOutlineUsers size={22} />,
      label: "Customers",
      value: data.totalCustomers.toLocaleString("en-IN"),
      color: "#7c3aed",
      bg: "#f5f3ff",
      hint: `+${data.newThisMonth} new this month`,
      tooltip: "Active customer accounts",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map(({ key, ...card }) => (
        <CustomStatCard key={key} {...card} />
      ))}
    </div>
  );
};

export default Dashboardkpicards;
