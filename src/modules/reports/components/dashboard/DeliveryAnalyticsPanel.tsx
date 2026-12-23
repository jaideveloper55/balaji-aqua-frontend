import React, { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { HiOutlineTruck } from "react-icons/hi";
import CustomSectionCard from "../../../../components/common/CustomSectionCard";
import CustomEmpty from "../../../../components/common/CustomEmpty";
import { BASE_TOOLTIP } from "../../constants/Reports.constants";
import { DeliveryStat } from "../../types/Reports";

interface Props {
  data: DeliveryStat[];
  /** "wide" puts the chart and the breakdown side by side. */
  layout?: "compact" | "wide";
}

const DeliveryAnalyticsPanel: React.FC<Props> = ({
  data,
  layout = "compact",
}) => {
  const total = data.reduce((s, d) => s + d.count, 0);
  const delivered = data.find((d) => d.status === "Delivered")?.count ?? 0;
  const successPct = total > 0 ? Math.round((delivered / total) * 100) : 0;
  const wide = layout === "wide";

  const option = useMemo<EChartsOption>(
    () => ({
      tooltip: {
        trigger: "item",
        ...BASE_TOOLTIP,
        formatter: (p: any) =>
          `<div style="font-weight:700;color:#1e293b">${p.name}</div>
           <div style="color:#64748b;margin-top:4px">${p.value.toLocaleString(
             "en-IN"
           )} orders (${p.percent}%)</div>`,
      },
      series: [
        {
          type: "pie",
          radius: ["62%", "86%"],
          center: ["50%", "50%"],
          padAngle: 3,
          itemStyle: { borderRadius: 6, borderColor: "#fff", borderWidth: 2 },
          label: { show: false },
          labelLine: { show: false },
          emphasis: { scale: true, scaleSize: 5 },
          data: data.map((d) => ({
            value: d.count,
            name: d.status,
            itemStyle: { color: d.color },
          })),
        },
      ],
    }),
    [data]
  );

  return (
    <CustomSectionCard
      title="Delivery status"
      subtitle={`${total.toLocaleString("en-IN")} orders in this period`}
      icon={<HiOutlineTruck size={16} />}
    >
      {total === 0 ? (
        <CustomEmpty
          icon={<HiOutlineTruck size={24} />}
          title="No deliveries"
          description="Nothing was dispatched in this period."
          tone="slate"
          size="sm"
        />
      ) : (
        <div
          className={
            wide
              ? "grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
              : "flex flex-col"
          }
        >
          <div className="relative">
            <ReactECharts
              option={option}
              style={{ height: wide ? 260 : 200, width: "100%" }}
              opts={{ renderer: "svg" }}
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <p className="text-2xl font-extrabold text-slate-800 leading-none tabular-nums">
                  {successPct}%
                </p>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-1">
                  Delivered
                </p>
              </div>
            </div>
          </div>

          <ul
            className={`flex flex-col gap-3 ${
              wide ? "" : "mt-4 pt-4 border-t border-slate-100"
            }`}
          >
            {data.map((item) => {
              const pct = total > 0 ? (item.count / total) * 100 : 0;
              return (
                <li key={item.status}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="flex items-center gap-2 text-slate-600 font-medium">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: item.color }}
                      />
                      {item.status}
                    </span>
                    <span className="flex items-center gap-2 tabular-nums">
                      <span className="font-bold text-slate-800">
                        {item.count.toLocaleString("en-IN")}
                      </span>
                      <span className="text-slate-400 w-10 text-right">
                        {pct.toFixed(pct < 10 ? 1 : 0)}%
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: item.color }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </CustomSectionCard>
  );
};

export default DeliveryAnalyticsPanel;
