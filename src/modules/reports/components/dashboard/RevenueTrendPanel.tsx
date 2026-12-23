import React, { useMemo, useState } from "react";
import { Button, Tooltip } from "antd";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import { HiOutlineDownload, HiOutlineTrendingUp } from "react-icons/hi";
import CustomSectionCard from "../../../../components/common/CustomSectionCard";
import CustomTabs from "../../../../components/common/CustomTabs";
import CustomEmpty from "../../../../components/common/CustomEmpty";
import { useOrgConfig } from "../../../../config/OrgThemeContext";
import { BASE_TOOLTIP } from "../../constants/Reports.constants";
import { RevenueTrendPoint } from "../../types/Reports";
import { exportData } from "../../utils/export";
import { formatINR } from "../../utils/format";

interface Props {
  data: RevenueTrendPoint[];
}

type View = "revenue" | "profit";

const VIEWS = [
  { key: "revenue", label: "Revenue" },
  { key: "profit", label: "Profit" },
];

const axisMoney = (v: number) =>
  v >= 100000
    ? `₹${(v / 100000).toFixed(1)}L`
    : v >= 1000
    ? `₹${Math.round(v / 1000)}k`
    : `₹${v}`;

const AXIS_LABEL = { fontSize: 11, color: "#94a3b8" };
const SPLIT_LINE = { lineStyle: { color: "#f1f5f9", type: "dashed" as const } };

const area = (hex: string, alpha = 0.28) => ({
  color: {
    type: "linear" as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: `${hex}${Math.round(alpha * 255).toString(16)}` },
      { offset: 1, color: `${hex}00` },
    ],
  },
});

const Summary: React.FC<{ label: string; value: string; accent: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
      <span className="w-2 h-2 rounded-full" style={{ background: accent }} />
      {label}
    </p>
    <p className="text-lg font-extrabold text-slate-900 tabular-nums mt-1">
      {value}
    </p>
  </div>
);

const RevenueTrendPanel: React.FC<Props> = ({ data }) => {
  const [view, setView] = useState<View>("revenue");
  const { theme } = useOrgConfig();
  const brand = theme.primary;

  const totalRevenue = data.reduce((s, d) => s + d.revenue, 0);
  const totalProfit = data.reduce((s, d) => s + d.profit, 0);
  const totalOrders = data.reduce((s, d) => s + d.orders, 0);
  const margin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  const option = useMemo<EChartsOption>(() => {
    const long = data.length > 45;
    const dates = data.map((d) =>
      new Date(d.date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    );
    const showSymbol = data.length <= 14;
    const base: EChartsOption = {
      tooltip: { trigger: "axis", ...BASE_TOOLTIP },
      legend: {
        top: 0,
        right: 0,
        icon: "circle",
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { fontSize: 11, color: "#64748b", fontWeight: 500 },
      },
      grid: { left: 4, right: 4, top: 36, bottom: 4, containLabel: true },
      xAxis: {
        type: "category",
        data: dates,
        boundaryGap: view === "revenue",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { ...AXIS_LABEL, hideOverlap: true },
      },
    };

    if (view === "revenue") {
      return {
        ...base,
        tooltip: {
          ...base.tooltip,
          valueFormatter: undefined,
          formatter: (params: any) => {
            const rows = (params as any[])
              .map(
                (p) => `<div style="display:flex;gap:8px;align-items:center;margin-top:4px">
                  <span style="width:8px;height:8px;border-radius:50%;background:${p.color}"></span>
                  <span style="color:#64748b">${p.seriesName}</span>
                  <b style="margin-left:auto;color:#1e293b">${
                    p.seriesName === "Revenue" ? formatINR(p.value) : p.value
                  }</b></div>`
              )
              .join("");
            return `<div style="font-weight:700;color:#1e293b">${params[0].axisValue}</div>${rows}`;
          },
        },
        yAxis: [
          {
            type: "value",
            axisLabel: { ...AXIS_LABEL, formatter: axisMoney },
            splitLine: SPLIT_LINE,
          },
          {
            type: "value",
            axisLabel: AXIS_LABEL,
            splitLine: { show: false },
          },
        ],
        series: [
          {
            name: "Orders",
            type: "bar",
            yAxisIndex: 1,
            data: data.map((d) => d.orders),
            barMaxWidth: long ? 6 : 16,
            itemStyle: { color: "#e2e8f0", borderRadius: [4, 4, 0, 0] },
            emphasis: { itemStyle: { color: "#cbd5e1" } },
          },
          {
            name: "Revenue",
            type: "line",
            smooth: true,
            data: data.map((d) => d.revenue),
            showSymbol,
            symbolSize: 7,
            lineStyle: { color: brand, width: 3 },
            itemStyle: { color: brand, borderColor: "#fff", borderWidth: 2 },
            areaStyle: area(brand),
          },
        ],
      };
    }

    return {
      ...base,
      tooltip: { ...base.tooltip, valueFormatter: (v: any) => formatINR(v) },
      yAxis: {
        type: "value",
        axisLabel: { ...AXIS_LABEL, formatter: axisMoney },
        splitLine: SPLIT_LINE,
      },
      series: [
        {
          name: "Profit",
          type: "line",
          smooth: true,
          data: data.map((d) => d.profit),
          showSymbol,
          symbolSize: 7,
          lineStyle: { color: "#16a34a", width: 3 },
          itemStyle: { color: "#16a34a" },
          areaStyle: area("#16a34a"),
        },
        {
          name: "Expenses",
          type: "line",
          smooth: true,
          data: data.map((d) => d.cost),
          showSymbol,
          symbolSize: 7,
          lineStyle: { color: "#ef4444", width: 2, type: "dashed" },
          itemStyle: { color: "#ef4444" },
        },
      ],
    };
  }, [data, view, brand]);

  const handleExport = () => {
    exportData("excel", {
      filename: "revenue-trend",
      title: "Revenue Trend Report",
      meta: [
        { label: "Total Revenue", value: formatINR(totalRevenue) },
        { label: "Total Profit", value: formatINR(totalProfit) },
        { label: "Profit Margin", value: `${margin.toFixed(1)}%` },
      ],
      columns: [
        { key: "date", label: "Date" },
        { key: "revenue", label: "Revenue (₹)" },
        { key: "orders", label: "Orders" },
        { key: "cost", label: "Expenses (₹)" },
        { key: "profit", label: "Profit (₹)" },
      ],
      rows: data,
    });
  };

  return (
    <CustomSectionCard
      title="Revenue trend"
      subtitle={
        data.length === 1
          ? "Today's performance"
          : `Daily performance over ${data.length} days`
      }
      icon={<HiOutlineTrendingUp size={16} />}
      action={
        data.length > 0 && (
          <>
            <CustomTabs
              items={VIEWS}
              activeKey={view}
              onChange={(k) => setView(k as View)}
              className="w-44"
            />
            <Tooltip title="Download as Excel">
              <Button
                icon={<HiOutlineDownload size={15} />}
                onClick={handleExport}
                className="!rounded-xl !h-9 !w-9"
                aria-label="Download revenue trend as Excel"
              />
            </Tooltip>
          </>
        )
      }
    >
      {data.length === 0 ? (
        <CustomEmpty
          icon={<HiOutlineTrendingUp size={24} />}
          title="No days selected"
          description="Pick a start and end date to see the revenue trend."
          size="sm"
        />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            <Summary
              label="Revenue"
              value={formatINR(totalRevenue, true)}
              accent={brand}
            />
            <Summary
              label="Orders"
              value={totalOrders.toLocaleString("en-IN")}
              accent="#94a3b8"
            />
            <Summary
              label="Profit"
              value={formatINR(totalProfit, true)}
              accent="#16a34a"
            />
            <Summary
              label="Margin"
              value={`${margin.toFixed(1)}%`}
              accent="#f59e0b"
            />
          </div>
          <ReactECharts
            option={option}
            notMerge
            style={{ height: 300, width: "100%" }}
            opts={{ renderer: "svg" }}
          />
        </>
      )}
    </CustomSectionCard>
  );
};

export default RevenueTrendPanel;
