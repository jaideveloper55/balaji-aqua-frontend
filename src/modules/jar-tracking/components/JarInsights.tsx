import React, { useMemo } from "react";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import dayjs from "dayjs";
import { HiOutlineChartBar, HiOutlineTruck } from "react-icons/hi";
import CustomSectionCard from "../../../components/common/CustomSectionCard";
import { useOrgConfig } from "../../../config/OrgThemeContext";
import type { JarOverview } from "../types/JarTracking";

const COLLECTED_COLOR = "#0D9B6C";

const JarInsights: React.FC<Pick<JarOverview, "daily" | "drivers">> = ({ daily, drivers }) => {
  const { theme } = useOrgConfig();
  const given = daily.reduce((sum, d) => sum + d.given, 0);
  const collected = daily.reduce((sum, d) => sum + d.collected, 0);
  const gap = given - collected;

  const option = useMemo<EChartsOption>(() => {
    const bar = (name: string, key: "given" | "collected", color: string) => ({
      name,
      type: "bar" as const,
      barMaxWidth: 14,
      barGap: "15%",
      itemStyle: { color, borderRadius: [4, 4, 0, 0] },
      data: daily.map((d) => d[key]),
    });
    return {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { top: 0, left: 0, icon: "circle", itemWidth: 8, itemHeight: 8, textStyle: { color: "#475569" } },
      grid: { left: 0, right: 8, top: 40, bottom: 0, containLabel: true },
      xAxis: {
        type: "category",
        data: daily.map((d) => dayjs(d.date).format("D MMM")),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11, color: "#64748b" },
      },
      yAxis: {
        type: "value",
        axisLabel: { fontSize: 11, color: "#64748b" },
        splitLine: { lineStyle: { color: "#f1f5f9" } },
      },
      series: [bar("Given", "given", theme.primary), bar("Collected", "collected", COLLECTED_COLOR)],
    };
  }, [daily, theme.primary]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 min-w-0">
        <CustomSectionCard
          icon={<HiOutlineChartBar size={18} />}
          title={
            gap > 0
              ? `${gap} more jars went out than came back`
              : gap < 0
                ? `${-gap} more jars came back than went out`
                : "Every jar sent out was matched by one collected"
          }
          subtitle={`Last ${daily.length} days · ${given} given, ${collected} collected`}
        >
          <ReactECharts option={option} style={{ height: 280, width: "100%" }} opts={{ renderer: "svg" }} />
        </CustomSectionCard>
      </div>
      <CustomSectionCard
        icon={<HiOutlineTruck size={18} />}
        title="Collection by driver"
        subtitle={`Last ${daily.length} days`}
      >
        {drivers.length === 0 && (
          <p className="text-sm text-slate-500">Add delivery boys in User Access Management to compare them.</p>
        )}
        <ul className="space-y-5">
          {drivers.map((d) => {
            const pct = d.given ? Math.round((d.collected / d.given) * 100) : 0;
            return (
              <li key={d.id}>
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="font-semibold text-slate-800">{d.name}</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {d.given ? `${pct}%` : "–"}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(pct, 100)}%`, background: COLLECTED_COLOR }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {d.collected} collected of {d.given} given · {d.visits} visits
                </p>
              </li>
            );
          })}
        </ul>
      </CustomSectionCard>
    </div>
  );
};

export default JarInsights;
