import React from "react";
import { HiOutlineCash } from "react-icons/hi";
import CustomSectionCard from "../../../../components/common/CustomSectionCard";
import CustomEmpty from "../../../../components/common/CustomEmpty";
import { FinancialBreakdown } from "../../types/Reports";
import { formatINR } from "../../utils/format";

interface Props {
  income: FinancialBreakdown[];
  expense: FinancialBreakdown[];
}

const Tile: React.FC<{
  label: string;
  value: string;
  tone: "green" | "red" | "brand" | "amber";
  aside?: React.ReactNode;
}> = ({ label, value, tone, aside }) => {
  const styles = {
    green: "bg-emerald-50/70 border-emerald-100 text-emerald-700",
    red: "bg-red-50/70 border-red-100 text-red-600",
    brand:
      "bg-[var(--brand-soft)] border-[color:var(--brand-100)] text-[color:var(--brand-primary)]",
    amber: "bg-amber-50/70 border-amber-100 text-amber-700",
  }[tone];
  return (
    <div className={`rounded-xl border px-4 py-3 ${styles}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider">{label}</p>
      <div className="flex items-baseline justify-between gap-2 mt-1">
        <p className="text-xl font-extrabold text-slate-900 tabular-nums">
          {value}
        </p>
        {aside}
      </div>
    </div>
  );
};

const Breakdown: React.FC<{
  title: string;
  rows: FinancialBreakdown[];
  color: string;
}> = ({ title, rows, color }) => {
  const sorted = [...rows].sort((a, b) => b.amount - a.amount);
  const total = sorted.reduce((s, r) => s + r.amount, 0) || 1;
  return (
    <div>
      <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
        {title}
      </p>
      <ul className="flex flex-col gap-3">
        {sorted.map((r) => {
          const pct = (r.amount / total) * 100;
          return (
            <li key={r.category}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-600">{r.category}</span>
                <span className="tabular-nums">
                  <span className="font-bold text-slate-800">
                    {formatINR(r.amount, true)}
                  </span>
                  <span className="text-slate-400 ml-2 inline-block w-9 text-right">
                    {pct.toFixed(0)}%
                  </span>
                </span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: color }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const FinancialBreakdownPanel: React.FC<Props> = ({ income, expense }) => {
  const totalIncome = income.reduce((s, d) => s + d.amount, 0);
  const totalExpense = expense.reduce((s, d) => s + d.amount, 0);
  const net = totalIncome - totalExpense;
  const margin = totalIncome > 0 ? (net / totalIncome) * 100 : 0;

  return (
    <CustomSectionCard
      title="Income vs expense"
      subtitle="Where the money came from and where it went"
      icon={<HiOutlineCash size={16} />}
    >
      {totalIncome === 0 && totalExpense === 0 ? (
        <CustomEmpty
          icon={<HiOutlineCash size={24} />}
          title="No transactions"
          description="There is no income or expense in this period."
          tone="slate"
          size="sm"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            <Tile
              label="Income"
              value={formatINR(totalIncome, true)}
              tone="green"
            />
            <Tile
              label="Expense"
              value={formatINR(totalExpense, true)}
              tone="red"
            />
            <Tile
              label={net >= 0 ? "Net profit" : "Net loss"}
              value={formatINR(Math.abs(net), true)}
              tone={net >= 0 ? "brand" : "amber"}
              aside={
                <span className="text-xs font-bold tabular-nums">
                  {margin.toFixed(1)}% margin
                </span>
              }
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            <Breakdown title="Income sources" rows={income} color="#16a34a" />
            <Breakdown title="Expenses" rows={expense} color="#ef4444" />
          </div>
        </>
      )}
    </CustomSectionCard>
  );
};

export default FinancialBreakdownPanel;
