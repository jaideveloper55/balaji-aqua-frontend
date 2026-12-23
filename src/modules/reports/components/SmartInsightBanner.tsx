import React from "react";
import { HiOutlineLightBulb } from "react-icons/hi";

export interface Insight {
  label: string;
  tone: "positive" | "negative" | "neutral";
}

interface Props {
  insights: Insight[];
  summary: React.ReactNode;
}

const TONE: Record<Insight["tone"], string> = {
  positive: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  negative: "bg-red-50 text-red-700 ring-red-100",
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
};

const SmartInsightBanner: React.FC<Props> = ({ insights, summary }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 print:hidden relative overflow-hidden">
    <div className="absolute inset-y-0 left-0 w-1 bg-[var(--brand-primary)]" />
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 rounded-xl bg-[var(--brand-soft)] ring-1 ring-[color:var(--brand-100)] text-[color:var(--brand-primary)] flex items-center justify-center shrink-0">
        <HiOutlineLightBulb size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-bold text-[color:var(--brand-primary)] uppercase tracking-wider">
          Key takeaways
        </p>
        <p className="text-sm text-slate-700 mt-1 leading-relaxed">{summary}</p>
        {insights.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {insights.map((i) => (
              <span
                key={i.label}
                className={`text-xs font-semibold px-2.5 py-1 rounded-lg ring-1 ${TONE[i.tone]}`}
              >
                {i.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);

export default SmartInsightBanner;
