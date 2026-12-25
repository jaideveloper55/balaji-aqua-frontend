import React from "react";
import { HiOutlineExclamation, HiOutlineHome, HiOutlineUsers } from "react-icons/hi";
import { TbBottle } from "react-icons/tb";
import CustomStatCard from "../../../components/common/CustomStatCard";
import type { JarTotals } from "../types/JarTracking";

interface Props {
  /** Undefined until loaded: the cards show a dash, not a wrong zero. */
  totals?: JarTotals;
  customersHolding: number;
}

const JarStatCards: React.FC<Props> = ({ totals, customersHolding }) => {
  const show = (count: (t: JarTotals) => number) =>
    totals ? count(totals).toLocaleString("en-IN") : "–";
  const cards = [
    {
      label: "Total jars",
      value: show((t) => t.owned),
      icon: <TbBottle size={22} />,
      color: "var(--brand-primary)",
      bg: "var(--brand-soft)",
      hint: "Usable jars you own",
      tooltip: "Jars in the plant plus jars with customers",
    },
    {
      label: "In plant",
      value: show((t) => Math.max(0, t.inPlant)),
      icon: <HiOutlineHome size={22} />,
      color: "#059669",
      bg: "#ecfdf5",
      hint: "Available to fill and send",
    },
    {
      label: "With customers",
      value: show((t) => t.withCustomers),
      icon: <HiOutlineUsers size={22} />,
      color: "#0284c7",
      bg: "#f0f9ff",
      hint: `Held by ${customersHolding} ${customersHolding === 1 ? "customer" : "customers"}`,
    },
    {
      label: "Damaged & lost",
      value: show((t) => t.damaged + t.lost),
      icon: <HiOutlineExclamation size={22} />,
      color: "#d97706",
      bg: "#fffbeb",
      hint: `${show((t) => t.damaged)} damaged · ${show((t) => t.lost)} lost`,
      tooltip: "Already taken out of the total",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => (
        <CustomStatCard key={card.label} {...card} />
      ))}
    </div>
  );
};

export default JarStatCards;
