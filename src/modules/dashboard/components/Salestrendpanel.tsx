import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";
import dayjs from "dayjs";
import { Skeleton } from "antd";
import { HiOutlineTrendingUp } from "react-icons/hi";
import { useOrgConfig } from "../../../config/OrgThemeContext";
import { getSalesTrendApi } from "../api/Dashboard.api";

const COLLECTED = "#059669";

const inr = (n: number) =>
  `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n)}`;
// Axis labels: keep one decimal when needed so 2,500 and 3,000 don't both read "₹3k".
const trim = (v: number) => String(Number(v.toFixed(1)));
const shortInr = (n: number) =>
  n >= 100000 ? `₹${trim(n / 100000)}L` : n >= 1000 ? `₹${trim(n / 1000)}k` : `₹${n}`;

interface Props {
  /** Selected range, YYYY-MM-DD. */
  from: string;
  to: string;
  /** Today's local date, YYYY-MM-DD. */
  today: string;
}

type Grain = "day" | "week" | "month";
interface Bucket {
  from: string;
  to: string;
}

const FMT = "YYYY-MM-DD";

/**
 * Splits the selected range into chart points:
 *  - a single day → the 7 days ending on it (one bar alone says nothing)
 *  - up to 31 days → one point per day
 *  - up to ~4 months → one point per week
 *  - longer → one point per month
 * Each point is one `/dashboard/summary` call for that slice (cached), so no
 * backend change is needed.
 */
const bucketsFor = (from: string, to: string): { grain: Grain; buckets: Bucket[] } => {
  const start = dayjs(from);
  const end = dayjs(to);
  const span = end.diff(start, "day") + 1;

  if (span <= 1) {
    return {
      grain: "day",
      buckets: Array.from({ length: 7 }, (_, i) => {
        const d = end.subtract(6 - i, "day").format(FMT);
        return { from: d, to: d };
      }),
    };
  }
  if (span <= 31) {
    return {
      grain: "day",
      buckets: Array.from({ length: span }, (_, i) => {
        const d = start.add(i, "day").format(FMT);
        return { from: d, to: d };
      }),
    };
  }
  const grain: Grain = span <= 120 ? "week" : "month";
  const buckets: Bucket[] = [];
  let cur = start;
  while (!cur.isAfter(end)) {
    const next = grain === "week" ? cur.add(6, "day") : cur.endOf("month");
    const last = next.isAfter(end) ? end : next;
    buckets.push({ from: cur.format(FMT), to: last.format(FMT) });
    cur = last.add(1, "day");
  }
  return { grain, buckets };
};

const rangeText = (b: Bucket) =>
  b.from === b.to
    ? dayjs(b.from).format("ddd, D MMM")
    : `${dayjs(b.from).format("D MMM")} – ${dayjs(b.to).format("D MMM YYYY")}`;

const SalesTrendPanel: React.FC<Props> = ({ from, to, today }) => {
  const { theme } = useOrgConfig();

  const { grain, buckets } = useMemo(() => bucketsFor(from, to), [from, to]);
  const singleDay = from === to;

  const axisLabel = (b: Bucket) => {
    if (grain === "month") return dayjs(b.from).format("MMM YY");
    if (grain === "week") return `${dayjs(b.from).format("D MMM")}`;
    if (b.from === today) return "Today";
    return buckets.length <= 7 ? dayjs(b.from).format("ddd D") : dayjs(b.from).format("D MMM");
  };

  // One request for the whole chart: GET /dashboard/sales-trend.
  const reqFrom = buckets[0].from;
  const reqTo = buckets[buckets.length - 1].to;
  const { data, isLoading: loading, isError: failed } = useQuery({
    queryKey: ["dashboard-sales-trend", reqFrom, reqTo, grain],
    queryFn: () =>
      getSalesTrendApi({ dateFrom: reqFrom, dateTo: reqTo, groupBy: grain }).then((res) => res.data),
    staleTime: 1000 * 60,
  });

  // Keep the frontend's buckets as the frame so labels never shift; fill in
  // the backend's numbers by bucket start.
  const byFrom = new Map((data?.points ?? []).map((p) => [p.from, p]));
  const points = buckets.map((b) => {
    const p = byFrom.get(b.from);
    return {
      bucket: b,
      billed: p?.billed ?? 0,
      collected: p?.collected ?? 0,
      invoices: p?.invoices ?? 0,
    };
  });

  const totalBilled = points.reduce((s, p) => s + p.billed, 0);
  const totalCollected = points.reduce((s, p) => s + p.collected, 0);
  const collectRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
  const best = points.reduce((a, b) => (b.billed > a.billed ? b : a), points[0]);

  const option = useMemo<EChartsOption>(
    () => ({
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow", shadowStyle: { color: "rgba(148,163,184,0.08)" } },
        backgroundColor: "#fff",
        borderColor: "#e2e8f0",
        padding: 12,
        textStyle: { fontSize: 12, color: "#334155" },
        extraCssText: "border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.08);",
        formatter: (params: unknown) => {
          const list = params as { dataIndex: number }[];
          const p = points[list[0].dataIndex];
          const row = (color: string, label: string, value: string) =>
            `<div style="display:flex;align-items:center;gap:8px;margin-top:4px">
              <span style="width:8px;height:8px;border-radius:50%;background:${color}"></span>
              <span style="color:#64748b">${label}</span>
              <b style="margin-left:auto;padding-left:16px;color:#0f172a">${value}</b></div>`;
          return `<div style="font-weight:700;color:#0f172a">${rangeText(p.bucket)}</div>
            ${row(theme.primary, "Billed", inr(p.billed))}
            ${row(COLLECTED, "Collected", inr(p.collected))}
            ${row("#94a3b8", "Invoices", String(p.invoices))}`;
        },
      },
      grid: { left: 8, right: 8, top: 16, bottom: 8, containLabel: true },
      xAxis: {
        type: "category",
        data: points.map((p) => axisLabel(p.bucket)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11, color: "#94a3b8", fontWeight: 500, hideOverlap: true },
      },
      yAxis: {
        type: "value",
        axisLabel: { fontSize: 11, color: "#94a3b8", formatter: (v: number) => shortInr(v) },
        splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
      },
      series: [
        {
          name: "Billed",
          type: "bar",
          barMaxWidth: 28,
          data: points.map((p) => p.billed),
          itemStyle: { color: theme.primary, borderRadius: [6, 6, 0, 0] },
        },
        {
          name: "Collected",
          type: "line",
          smooth: 0.25,
          symbol: "circle",
          symbolSize: 7,
          data: points.map((p) => p.collected),
          lineStyle: { color: COLLECTED, width: 3 },
          itemStyle: { color: COLLECTED, borderColor: "#fff", borderWidth: 2 },
        },
      ],
    }),
    // points is derived from results; stringify keeps the memo stable per data change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(points), theme.primary, grain, today],
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--brand-soft)] text-[color:var(--brand-primary)] flex items-center justify-center">
            <HiOutlineTrendingUp size={16} />
          </div>
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900">
              {singleDay
                ? `Sales — 7 days to ${to === today ? "today" : dayjs(to).format("D MMM")}`
                : `Sales — ${dayjs(from).format("D MMM")} to ${dayjs(to).format("D MMM YYYY")}`}
            </h3>
            <p className="text-[12px] text-slate-500">Billed vs collected each {grain}</p>
          </div>
        </div>

        {!loading && !failed && (
          <div className="flex flex-wrap items-center gap-5">
            <Figure label="Billed" value={inr(totalBilled)} dot={theme.primary} />
            <Figure label="Collected" value={inr(totalCollected)} dot={COLLECTED} />
            <Figure
              label="Collected vs billed"
              value={totalBilled > 0 ? `${collectRate}%` : "—"}
              tone={collectRate >= 80 ? "good" : collectRate > 0 ? "warn" : undefined}
              note={collectRate > 100 ? "Includes old dues paid" : undefined}
            />
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton active paragraph={{ rows: 6 }} title={false} />
      ) : failed ? (
        <p className="py-16 text-center text-sm text-slate-500">
          Couldn't load sales for this period. Use Refresh to try again.
        </p>
      ) : totalBilled === 0 && totalCollected === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          No sales in this period.
        </p>
      ) : (
        <>
          <ReactECharts option={option} style={{ height: 260, width: "100%" }} opts={{ renderer: "svg" }} notMerge />
          {best && best.billed > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              Best {grain}: <span className="font-semibold text-slate-700">{rangeText(best.bucket)}</span> with {inr(best.billed)} billed.
            </p>
          )}
        </>
      )}
    </div>
  );
};

const Figure: React.FC<{
  label: string;
  value: string;
  dot?: string;
  tone?: "good" | "warn";
  note?: string;
}> = ({ label, value, dot, tone, note }) => (
  <div>
    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
      {dot && <span className="w-2 h-2 rounded-full" style={{ background: dot }} />}
      {label}
    </p>
    <p
      className={`text-[17px] font-bold tabular-nums ${
        tone === "good" ? "text-emerald-600" : tone === "warn" ? "text-amber-600" : "text-slate-900"
      }`}
    >
      {value}
    </p>
    {note && <p className="text-[11px] text-slate-500 -mt-0.5">{note}</p>}
  </div>
);

export default SalesTrendPanel;
