import React from "react";
import {
  HiOutlineBeaker,
  HiOutlineCog,
  HiOutlineChartBar,
  HiOutlineCurrencyRupee,
} from "react-icons/hi";
import CustomStatCard from "../../../components/common/CustomStatCard";
import { ProductionStats } from "../types/Production";

interface Props {
  stats: ProductionStats;
  running: number;
  qcPending: number;
  monthlyCost: number;
}

const inr = (n: number) => n.toLocaleString("en-IN");
const lakh = (n: number) =>
  n >= 100000 ? `₹${(n / 100000).toFixed(2)} L` : `₹${inr(n)}`;

const ProductionStatCards: React.FC<Props> = ({
  stats,
  running,
  qcPending,
  monthlyCost,
}) => {
  const efficient = stats.efficiencyPct >= 85;
  const highWaste = stats.wastagePct > 5;

  const cards = [
    {
      key: "today",
      icon: <HiOutlineBeaker size={22} />,
      label: "Today's Output",
      value: `${inr(stats.totalProductionToday)} L`,
      color: "var(--brand-primary)",
      bg: "var(--brand-soft)",
      hint: `${inr(stats.totalUnitsToday)} units packed`,
      tooltip: "Litres filled across every batch today",
    },
    {
      key: "running",
      icon: <HiOutlineCog size={22} />,
      label: "Running Batches",
      value: running,
      color: "#0284c7",
      bg: "#f0f9ff",
      hint:
        qcPending > 0
          ? `${qcPending} waiting for quality check`
          : "All batches checked",
      tooltip: "Batches on the line right now",
    },
    {
      key: "efficiency",
      icon: <HiOutlineChartBar size={22} />,
      label: "Efficiency",
      value: `${stats.efficiencyPct}%`,
      color: efficient ? "#059669" : "#dc2626",
      bg: efficient ? "#ecfdf5" : "#fef2f2",
      hint: `${stats.wastagePct}% wastage${highWaste ? " — above 5% limit" : ""}`,
      tooltip: "Litres out ÷ litres in. 85% or more is healthy.",
      alert: !efficient || highWaste,
    },
    {
      key: "cost",
      icon: <HiOutlineCurrencyRupee size={22} />,
      label: "Avg Cost / Litre",
      value: `₹${stats.avgCostPerLitre.toFixed(2)}`,
      color: "#d97706",
      bg: "#fffbeb",
      hint: `${lakh(monthlyCost)} spent this month`,
      tooltip: "Water, power, labour, packaging and more, per litre",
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

export default ProductionStatCards;
