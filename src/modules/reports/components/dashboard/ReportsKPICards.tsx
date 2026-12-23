import React from "react";
import {
  HiOutlineCurrencyRupee,
  HiOutlineShoppingBag,
  HiOutlineUsers,
  HiOutlineCash,
} from "react-icons/hi";
import CustomStatCard from "../../../../components/common/CustomStatCard";
import { KPIData, ReportsKPIs } from "../../types/Reports";
import { formatValue, calcChange } from "../../utils/format";

interface Props {
  data: ReportsKPIs;
  /** Length of the selected period, used in the comparison label. */
  days: number;
}

const Trend: React.FC<{ data: KPIData; days: number }> = ({ data, days }) => {
  if (data.prev === 0 && data.current === 0) {
    return <span className="text-slate-400">No data in this period</span>;
  }
  const change = calcChange(data.current, data.prev);
  const up = change >= 0;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
          up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
        }`}
      >
        {up ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
      </span>
      <span className="text-[11px] text-slate-400">
        vs prev. {days === 1 ? "day" : `${days} days`}
      </span>
    </span>
  );
};

const ReportsKPICards: React.FC<Props> = ({ data, days }) => {
  const cards = [
    {
      key: "revenue",
      icon: <HiOutlineCurrencyRupee size={22} />,
      label: "Revenue",
      value: formatValue(data.revenue.current, "currency"),
      kpi: data.revenue,
      color: "var(--brand-primary)",
      bg: "var(--brand-soft)",
      tooltip: "Billing + event order sales in the selected period",
    },
    {
      key: "profit",
      icon: <HiOutlineCash size={22} />,
      label: data.profit.current >= 0 ? "Net Profit" : "Net Loss",
      value: formatValue(Math.abs(data.profit.current), "currency"),
      kpi: data.profit,
      color: "#16a34a",
      bg: "#16a34a14",
      tooltip: "Revenue minus all expenses",
    },
    {
      key: "orders",
      icon: <HiOutlineShoppingBag size={22} />,
      label: "Orders",
      value: formatValue(data.orders.current, "number"),
      kpi: data.orders,
      color: "#8b5cf6",
      bg: "#8b5cf614",
      tooltip: "All orders across POS, delivery and events",
    },
    {
      key: "customers",
      icon: <HiOutlineUsers size={22} />,
      label: "Active Customers",
      value: formatValue(data.customers.current, "number"),
      kpi: data.customers,
      color: "#f59e0b",
      bg: "#f59e0b14",
      tooltip: "Customers who placed at least one order",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map(({ key, kpi, ...rest }) => (
        <CustomStatCard
          key={key}
          {...rest}
          hint={<Trend data={kpi} days={days} />}
        />
      ))}
    </div>
  );
};

export default ReportsKPICards;
