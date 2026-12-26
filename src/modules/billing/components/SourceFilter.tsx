import React from "react";
import { HiOutlineCollection, HiOutlineShoppingBag, HiOutlineTruck } from "react-icons/hi";

export type BillSource = "all" | "DELIVERY" | "COUNTER";

const OPTIONS = [
  { value: "all", label: "All bills", icon: HiOutlineCollection },
  { value: "COUNTER", label: "Counter", icon: HiOutlineShoppingBag },
  { value: "DELIVERY", label: "Delivery", icon: HiOutlineTruck },
] as const;

const HINTS: Record<BillSource, string> = {
  all: "Counter and delivery together",
  COUNTER: "Bills not made from a delivery order",
  DELIVERY: "Bills made from delivery orders",
};

interface Props {
  value: BillSource;
  onChange: (value: BillSource) => void;
}

// Sits above the summary cards because it changes their totals too
const SourceFilter: React.FC<Props> = ({ value, onChange }) => (
  <div className="flex items-center gap-3 flex-wrap">
    <div
      role="group"
      aria-label="Show bills from"
      className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1"
    >
      {OPTIONS.map(({ value: key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={
            "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--brand-primary)] " +
            (value === key
              ? "bg-[var(--brand-soft)] text-[color:var(--brand-hover)]"
              : "text-gray-500 hover:bg-gray-50 hover:text-gray-800")
          }
        >
          <Icon aria-hidden="true" className="h-4 w-4" />
          {label}
        </button>
      ))}
    </div>
    <span className="text-[12px] text-gray-400">{HINTS[value]}</span>
  </div>
);

export default SourceFilter;
