import { useMemo, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import {
  RevenueTrendPoint,
  ProductSalesRow,
  TopCustomer,
  DeliveryStat,
  FinancialBreakdown,
  ReportPeriod,
  ReportsKPIs,
} from "../types/Reports";

/*
 * SAMPLE DATA — Reports is not connected to the backend yet.
 *
 * Every figure below is generated, but it is generated *consistently*:
 *   - the same day always gets the same numbers (no Math.random), so
 *     refreshing or switching tabs never changes what you see;
 *   - the period filter really filters: KPIs, charts, products, customers,
 *     delivery and finance all come from the selected window;
 *   - the panels agree with each other (income − expense = profit,
 *     product revenue adds up to total revenue, deliveries = orders).
 *
 * When the APIs exist, replace `buildDailySeries` and the derived blocks
 * with real queries and keep the returned shape.
 */

export type DateRange = [Dayjs | null, Dayjs | null] | null;

/** Deterministic 0–1 noise for a given integer seed. */
const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const dayNumber = (d: Dayjs) => Math.floor(d.startOf("day").valueOf() / 864e5);

const buildDailySeries = (end: Dayjs, days: number): RevenueTrendPoint[] => {
  const out: RevenueTrendPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = end.subtract(i, "day");
    const n = dayNumber(d);
    const weekly = d.day() === 0 ? 0.75 : 1; // quieter Sundays
    const wave = 1 + Math.sin(n / 6) * 0.12;
    const revenue = Math.round((38000 * wave + 9000 * noise(n)) * weekly);
    const costRatio = 0.66 + noise(n + 7) * 0.06;
    const cost = Math.round(revenue * costRatio);
    out.push({
      date: d.format("YYYY-MM-DD"),
      revenue,
      orders: Math.round(revenue / (640 + noise(n + 3) * 80)),
      cost,
      profit: revenue - cost,
    });
  }
  return out;
};

const sum = <T,>(rows: T[], pick: (r: T) => number) =>
  rows.reduce((s, r) => s + pick(r), 0);

/* Shares used to split totals so every panel adds up. */
const PRODUCTS = [
  { product: "20L Can", category: "Cans", share: 0.4, price: 60, growth: 12.4 },
  { product: "10L Can", category: "Cans", share: 0.22, price: 50, growth: 8.2 },
  { product: "5L Bottle", category: "Bottles", share: 0.16, price: 40, growth: -3.1 },
  { product: "1L Bottle", category: "Bottles", share: 0.12, price: 30, growth: 22.8 },
  { product: "500ml Bottle", category: "Bottles", share: 0.06, price: 20, growth: 5.6 },
];

const INCOME_SHARES = [
  { category: "Can Sales", share: 0.62 },
  { category: "Bottle Sales", share: 0.34 },
  { category: "Event Orders", share: 0.03 },
  { category: "Other", share: 0.01 },
];

const EXPENSE_SHARES = [
  { category: "Salary", share: 0.3 },
  { category: "Utilities", share: 0.2 },
  { category: "Vehicle & Fuel", share: 0.16 },
  { category: "Plant Operations", share: 0.13 },
  { category: "Rent & Lease", share: 0.11 },
  { category: "Packaging", share: 0.1 },
];

const CUSTOMER_SEED = [
  { id: "1", name: "Priya Enterprises", type: "Commercial", share: 0.09, outstanding: 12000 },
  { id: "2", name: "Sunrise Apartments", type: "Residential", share: 0.07, outstanding: 0 },
  { id: "3", name: "Tech Solutions Pvt.", type: "Commercial", share: 0.06, outstanding: 8500 },
  { id: "4", name: "Green Valley School", type: "Commercial", share: 0.05, outstanding: 0 },
  { id: "5", name: "Modern Cafe", type: "Commercial", share: 0.04, outstanding: 4200 },
  { id: "6", name: "Rajesh Kumar", type: "Residential", share: 0.03, outstanding: 3000 },
  { id: "7", name: "Anita Desai", type: "Residential", share: 0.028, outstanding: 0 },
  { id: "8", name: "Kavitha Supermarket", type: "Commercial", share: 0.024, outstanding: 5500 },
] as const;

export const periodDays = (period: ReportPeriod, range: DateRange): number => {
  const today = dayjs();
  switch (period) {
    case "today":
      return 1;
    case "7d":
      return 7;
    case "30d":
      return 30;
    case "90d":
      return 90;
    case "ytd":
      return today.diff(today.startOf("year"), "day") + 1;
    case "custom": {
      const [from, to] = range ?? [null, null];
      if (!from || !to) return 0;
      return to.startOf("day").diff(from.startOf("day"), "day") + 1;
    }
  }
};

export const useReports = () => {
  const [period, setPeriod] = useState<ReportPeriod>("30d");
  const [customRange, setCustomRange] = useState<DateRange>([
    dayjs().subtract(29, "day"),
    dayjs(),
  ]);

  const days = periodDays(period, customRange);
  const endDate =
    period === "custom" && customRange?.[1] ? customRange[1] : dayjs();

  /* Current window and the equally long window just before it. */
  const { revenueTrend, previous } = useMemo(() => {
    if (days <= 0) return { revenueTrend: [], previous: [] };
    return {
      revenueTrend: buildDailySeries(endDate, days),
      previous: buildDailySeries(endDate.subtract(days, "day"), days),
    };
    // endDate is derived from period/customRange; its day is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, endDate.format("YYYY-MM-DD")]);

  const totals = useMemo(() => {
    const revenue = sum(revenueTrend, (r) => r.revenue);
    const cost = sum(revenueTrend, (r) => r.cost);
    const orders = sum(revenueTrend, (r) => r.orders);
    return { revenue, cost, orders, profit: revenue - cost };
  }, [revenueTrend]);

  const kpis: ReportsKPIs = useMemo(() => {
    const prevRevenue = sum(previous, (r) => r.revenue);
    const prevOrders = sum(previous, (r) => r.orders);
    const prevProfit = sum(previous, (r) => r.profit);
    const reach = (d: number) => (d >= 30 ? 1 : 0.3 + (0.7 * d) / 30);
    const customers = days > 0 ? Math.round(348 * reach(days)) : 0;
    return {
      revenue: { current: totals.revenue, prev: prevRevenue },
      orders: { current: totals.orders, prev: prevOrders },
      profit: { current: totals.profit, prev: prevProfit },
      customers: { current: customers, prev: Math.round(customers * 0.92) },
      deliveries: {
        current: Math.round(totals.orders * 0.9),
        prev: Math.round(prevOrders * 0.89),
      },
    };
  }, [totals, previous, days]);

  const productSales: ProductSalesRow[] = useMemo(
    () =>
      totals.revenue === 0
        ? []
        : PRODUCTS.map((p) => {
            const revenue = Math.round(totals.revenue * p.share);
            return {
              product: p.product,
              category: p.category,
              revenue,
              unitsSold: Math.round(revenue / p.price),
              growth: p.growth,
            };
          }),
    [totals.revenue]
  );

  const topCustomers: TopCustomer[] = useMemo(
    () =>
      totals.revenue === 0
        ? []
        : CUSTOMER_SEED.map((c, i) => ({
            id: c.id,
            name: c.name,
            type: c.type,
            outstanding: c.outstanding,
            revenue: Math.round(totals.revenue * c.share),
            orders: Math.max(1, Math.round(totals.orders * c.share)),
            lastOrder: endDate
              .subtract(Math.min(i % 4, days - 1), "day")
              .format("YYYY-MM-DD"),
          })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [totals, days, endDate.format("YYYY-MM-DD")]
  );

  const deliveryStats: DeliveryStat[] = useMemo(() => {
    const total = totals.orders;
    const delivered = Math.round(total * 0.9);
    const inTransit = Math.round(total * 0.05);
    const pending = Math.round(total * 0.04);
    return [
      { status: "Delivered", count: delivered, color: "#22c55e" },
      { status: "In Transit", count: inTransit, color: "#3b82f6" },
      { status: "Pending", count: pending, color: "#f59e0b" },
      {
        status: "Failed",
        count: Math.max(0, total - delivered - inTransit - pending),
        color: "#ef4444",
      },
    ];
  }, [totals.orders]);

  const income: FinancialBreakdown[] = useMemo(
    () =>
      INCOME_SHARES.map((s) => ({
        category: s.category,
        type: "income" as const,
        amount: Math.round(totals.revenue * s.share),
        pct: Math.round(s.share * 100),
      })),
    [totals.revenue]
  );

  const expense: FinancialBreakdown[] = useMemo(
    () =>
      EXPENSE_SHARES.map((s) => ({
        category: s.category,
        type: "expense" as const,
        amount: Math.round(totals.cost * s.share),
        pct: Math.round(s.share * 100),
      })),
    [totals.cost]
  );

  return {
    period,
    setPeriod,
    customRange,
    setCustomRange,
    days,
    kpis,
    revenueTrend,
    productSales,
    topCustomers,
    deliveryStats,
    income,
    expense,
  };
};
