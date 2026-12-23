import React from "react";
import { HiOutlineExclamation, HiChevronRight } from "react-icons/hi";

export interface SmartAlert {
  label: string;
  color: "red" | "amber" | "blue";
  /** Opens the page where the user can act on this alert. */
  onClick?: () => void;
}

interface Props {
  alerts: SmartAlert[];
}

const CHIP_STYLES: Record<SmartAlert["color"], string> = {
  red: "border-rose-200 text-rose-700 hover:bg-rose-50",
  amber: "border-amber-200 text-amber-700 hover:bg-amber-50",
  blue: "border-[color:var(--brand-primary)]/30 text-[color:var(--brand-primary)] hover:bg-[var(--brand-soft)]",
};

const DOT_STYLES: Record<SmartAlert["color"], string> = {
  red: "bg-rose-500",
  amber: "bg-amber-500",
  blue: "bg-[var(--brand-primary)]",
};

const Smartalertstrip: React.FC<Props> = ({ alerts }) => {
  if (alerts.length === 0) return null;

  return (
    <div
      id="dashboard-alerts"
      className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50/70 border border-amber-200 px-4 py-3"
    >
      <div className="flex items-center gap-2 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center">
          <HiOutlineExclamation className="text-white" size={17} />
        </div>
        <span className="text-[13px] font-bold text-amber-900">Needs attention</span>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {alerts.map((a) => {
          const Tag = a.onClick ? "button" : "span";
          return (
            <Tag
              key={a.label}
              type={a.onClick ? "button" : undefined}
              onClick={a.onClick}
              className={`inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full text-[12px] font-semibold border bg-white transition-colors ${
                CHIP_STYLES[a.color]
              } ${a.onClick ? "cursor-pointer" : ""}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${DOT_STYLES[a.color]}`} />
              {a.label}
              {a.onClick && <HiChevronRight size={14} className="opacity-60" />}
            </Tag>
          );
        })}
      </div>
    </div>
  );
};

export default Smartalertstrip;
