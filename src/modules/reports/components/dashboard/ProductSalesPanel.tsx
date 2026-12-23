import React from "react";
import { HiOutlineCube } from "react-icons/hi";
import CustomSectionCard from "../../../../components/common/CustomSectionCard";
import CustomEmpty from "../../../../components/common/CustomEmpty";
import { ProductSalesRow } from "../../types/Reports";
import { formatINR } from "../../utils/format";

interface Props {
  data: ProductSalesRow[];
}

/**
 * Ranked list rather than a chart: product names stay readable and the
 * revenue, units and growth for each product sit on one line.
 */
const ProductSalesPanel: React.FC<Props> = ({ data }) => {
  const rows = [...data].sort((a, b) => b.revenue - a.revenue);
  const max = Math.max(...rows.map((r) => r.revenue), 1);
  const totalUnits = rows.reduce((s, r) => s + r.unitsSold, 0);

  return (
    <CustomSectionCard
      title="Top selling products"
      subtitle={`${totalUnits.toLocaleString("en-IN")} units sold`}
      icon={<HiOutlineCube size={16} />}
    >
      {rows.length === 0 ? (
        <CustomEmpty
          icon={<HiOutlineCube size={24} />}
          title="No sales"
          description="No products were sold in this period."
          tone="slate"
          size="sm"
        />
      ) : (
        <ol className="flex flex-col gap-4">
          {rows.map((r, i) => {
            const up = r.growth >= 0;
            return (
              <li key={r.product}>
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="text-xs font-bold text-slate-400 tabular-nums w-4">
                      {i + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-800 truncate">
                      {r.product}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatINR(r.revenue, true)}
                  </span>
                </div>
                <div className="ml-6 mt-1.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)]"
                    style={{ width: `${(r.revenue / max) * 100}%` }}
                  />
                </div>
                <div className="ml-6 mt-1 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>{r.unitsSold.toLocaleString("en-IN")} units</span>
                  <span
                    className={`font-semibold ${
                      up ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {up ? "▲" : "▼"} {Math.abs(r.growth).toFixed(1)}%
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </CustomSectionCard>
  );
};

export default ProductSalesPanel;
