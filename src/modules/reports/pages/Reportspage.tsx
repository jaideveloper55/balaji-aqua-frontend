import React, { useMemo, useState } from "react";
import { Button, Tooltip, message } from "antd";
import {
  HiOutlineDownload,
  HiOutlinePrinter,
  HiOutlineRefresh,
  HiOutlineInformationCircle,
} from "react-icons/hi";
import {
  TbChartBar,
  TbLayoutDashboard,
  TbCurrencyRupee,
  TbTruck,
  TbUsers,
  TbCash,
} from "react-icons/tb";

import CustomPageHeader from "../../../components/common/CustomPageHeader";
import CustomTabs from "../../../components/common/CustomTabs";
import CustomPdfPreviewModal from "../../../components/common/CustomPdfPreviewModal";

import { useReports } from "../hooks/useReports";
import { ExportPayload } from "../utils/export";
import { calcChange, formatINR } from "../utils/format";
import { PERIOD_OPTIONS } from "../constants/Reports.constants";
import { ReportTab } from "../types/Reports";
import {
  buildReportsPdf,
  type ReportSectionKey,
  type ReportsPdfData,
} from "../utils/reportsPdf";
import SmartInsightBanner, { Insight } from "../components/SmartInsightBanner";
import ReportFilters from "../components/dashboard/ReportFilters";
import ReportsKPICards from "../components/dashboard/ReportsKPICards";
import RevenueTrendPanel from "../components/dashboard/RevenueTrendPanel";
import DeliveryAnalyticsPanel from "../components/dashboard/DeliveryAnalyticsPanel";
import ProductSalesPanel from "../components/dashboard/ProductSalesPanel";
import FinancialBreakdownPanel from "../components/dashboard/FinancialBreakdownPanel";
import TopCustomersPanel from "../components/dashboard/TopCustomersPanel";
import ExportReportModal, {
  ExportFormat,
} from "../components/dashboard/ExportReportModal";

const TABS: { key: ReportTab; label: string; icon: React.ReactNode }[] = [
  { key: "overview", label: "Overview", icon: <TbLayoutDashboard size={15} /> },
  { key: "sales", label: "Sales", icon: <TbCurrencyRupee size={15} /> },
  { key: "delivery", label: "Delivery", icon: <TbTruck size={15} /> },
  { key: "customers", label: "Customers", icon: <TbUsers size={15} /> },
  { key: "financial", label: "Finance", icon: <TbCash size={15} /> },
];

const pct = (curr: number, prev: number) => {
  const c = calcChange(curr, prev);
  return `${c >= 0 ? "▲" : "▼"} ${Math.abs(c).toFixed(1)}%`;
};

const ReportsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [exportOpen, setExportOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const {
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
  } = useReports();

  const periodLabel = useMemo(() => {
    const name = PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? "";
    if (days <= 0) return "Custom range — no dates picked";
    if (period === "custom" && customRange?.[0] && customRange?.[1]) {
      return `${customRange[0].format("D MMM")} – ${customRange[1].format(
        "D MMM YYYY"
      )}`;
    }
    return name;
  }, [period, customRange, days]);

  /* Takeaways are computed from the same numbers the cards show. */
  const insight = (() => {
    if (days <= 0) return null;
    const revUp = kpis.revenue.current >= kpis.revenue.prev;
    const best = [...productSales].sort((a, b) => b.revenue - a.revenue)[0];
    const weakest = [...productSales].sort((a, b) => a.growth - b.growth)[0];
    const outstanding = topCustomers.reduce((s, c) => s + c.outstanding, 0);
    const owing = topCustomers.filter((c) => c.outstanding > 0).length;

    const chips: Insight[] = [
      {
        label: `Revenue ${pct(kpis.revenue.current, kpis.revenue.prev)}`,
        tone: revUp ? "positive" : "negative",
      },
      {
        label: `Profit ${pct(kpis.profit.current, kpis.profit.prev)}`,
        tone: kpis.profit.current >= kpis.profit.prev ? "positive" : "negative",
      },
    ];
    if (outstanding > 0) {
      chips.push({
        label: `${formatINR(outstanding, true)} due from top customers`,
        tone: "negative",
      });
    }

    const summary = (
      <>
        Revenue is{" "}
        <strong className={revUp ? "text-emerald-700" : "text-red-600"}>
          {revUp ? "up" : "down"}{" "}
          {Math.abs(calcChange(kpis.revenue.current, kpis.revenue.prev)).toFixed(
            1
          )}
          %
        </strong>{" "}
        on the previous {days === 1 ? "day" : `${days} days`}, from{" "}
        <strong>{kpis.orders.current.toLocaleString("en-IN")} orders</strong>.
        {best && (
          <>
            {" "}
            <strong>{best.product}</strong> brings in the most revenue
            {weakest && weakest.growth < 0 && (
              <>
                , while <strong>{weakest.product}</strong> sales fell{" "}
                <strong className="text-red-600">
                  {Math.abs(weakest.growth).toFixed(1)}%
                </strong>
              </>
            )}
            .
          </>
        )}
        {owing > 0 && (
          <>
            {" "}
            {owing} of your top customers still owe money: follow up from the
            Customers tab.
          </>
        )}
      </>
    );
    return { chips, summary };
  })();

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      message.success("Reports refreshed");
    }, 800);
  };

  const buildExportPayload = (
    _format: ExportFormat,
    sections: string[]
  ): ExportPayload => {
    const rows: { section: string; metric: string; value: string | number }[] =
      [];

    if (sections.includes("kpis")) {
      rows.push(
        { section: "Summary", metric: "Revenue", value: formatINR(kpis.revenue.current) },
        { section: "Summary", metric: "Net profit", value: formatINR(kpis.profit.current) },
        { section: "Summary", metric: "Orders", value: kpis.orders.current },
        { section: "Summary", metric: "Delivered", value: kpis.deliveries.current },
        { section: "Summary", metric: "Active customers", value: kpis.customers.current }
      );
    }
    if (sections.includes("revenue")) {
      revenueTrend.forEach((r) =>
        rows.push({
          section: "Daily revenue",
          metric: r.date,
          value: `${formatINR(r.revenue)} · ${r.orders} orders · ${formatINR(
            r.profit
          )} profit`,
        })
      );
    }
    if (sections.includes("products")) {
      productSales.forEach((p) =>
        rows.push({
          section: "Product",
          metric: p.product,
          value: `${p.unitsSold} units · ${formatINR(p.revenue)}`,
        })
      );
    }
    if (sections.includes("customers")) {
      topCustomers.forEach((c) =>
        rows.push({
          section: "Customer",
          metric: c.name,
          value: `${c.orders} orders · ${formatINR(c.revenue)} · ${formatINR(
            c.outstanding
          )} outstanding`,
        })
      );
    }
    if (sections.includes("delivery")) {
      deliveryStats.forEach((d) =>
        rows.push({ section: "Delivery", metric: d.status, value: d.count })
      );
    }
    if (sections.includes("financial")) {
      income.forEach((i) =>
        rows.push({ section: "Income", metric: i.category, value: formatINR(i.amount) })
      );
      expense.forEach((e) =>
        rows.push({ section: "Expense", metric: e.category, value: formatINR(e.amount) })
      );
    }

    return {
      filename: `balaji-aqua-report-${new Date().toISOString().slice(0, 10)}`,
      title: "Balaji Aqua — Business Report",
      meta: [{ label: "Period", value: periodLabel }],
      columns: [
        { key: "section", label: "Section" },
        { key: "metric", label: "Item" },
        { key: "value", label: "Value" },
      ],
      rows,
    };
  };

  const pdfData: ReportsPdfData = {
    periodLabel,
    kpis,
    revenueTrend,
    productSales,
    topCustomers,
    deliveryStats,
    income,
    expense,
    isSample: true,
  };

  const exportPdf = async (sections: string[]) => {
    const { pdf, fileName } = await buildReportsPdf(
      pdfData,
      sections as ReportSectionKey[]
    );
    pdf.save(fileName);
  };

  const noData = days <= 0;

  return (
    <div className="space-y-6 print:space-y-3">
      <CustomPageHeader
        icon={<TbChartBar className="text-white" size={20} />}
        title="Reports & Analytics"
        subtitle={`Sales, delivery and finance performance · ${periodLabel}`}
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <Tooltip title="Refresh">
              <Button
                aria-label="Refresh reports"
                icon={
                  <HiOutlineRefresh
                    size={15}
                    className={refreshing ? "animate-spin" : ""}
                  />
                }
                onClick={handleRefresh}
                className="!rounded-xl !h-9 !w-9"
              />
            </Tooltip>
            <Button
              icon={<HiOutlinePrinter size={15} />}
              onClick={() => setPrintOpen(true)}
              disabled={noData}
              className="!rounded-xl !h-9"
            >
              Print
            </Button>
            <Button
              type="primary"
              icon={<HiOutlineDownload size={15} />}
              onClick={() => setExportOpen(true)}
              disabled={noData}
              className="!rounded-xl !h-9 !font-semibold"
            >
              Export
            </Button>
          </div>
        }
      />

      <div
        role="note"
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50/70"
      >
        <HiOutlineInformationCircle
          size={17}
          className="text-amber-600 shrink-0"
        />
        <p className="text-[13px] text-amber-800">
          <span className="font-semibold">Sample figures.</span> Reports isn't
          connected to your billing, delivery and expense records yet, so these
          numbers are for layout only.
        </p>
      </div>

      <ReportFilters
        period={period}
        onPeriodChange={setPeriod}
        customRange={customRange}
        onCustomRange={setCustomRange}
        days={days}
      />

      <ReportsKPICards data={kpis} days={days} />

      {insight && (
        <SmartInsightBanner insights={insight.chips} summary={insight.summary} />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm overflow-x-auto print:hidden">
        <CustomTabs
          items={TABS}
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as ReportTab)}
          className="min-w-[560px]"
        />
      </div>

      <div role="tabpanel" aria-label={TABS.find((t) => t.key === activeTab)?.label}>
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <RevenueTrendPanel data={revenueTrend} />
            </div>
            <DeliveryAnalyticsPanel data={deliveryStats} />
            <ProductSalesPanel data={productSales} />
            <div className="lg:col-span-2">
              <FinancialBreakdownPanel income={income} expense={expense} />
            </div>
            <div className="lg:col-span-3">
              <TopCustomersPanel data={topCustomers} />
            </div>
          </div>
        )}

        {activeTab === "sales" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <RevenueTrendPanel data={revenueTrend} />
            </div>
            <ProductSalesPanel data={productSales} />
          </div>
        )}

        {activeTab === "delivery" && (
          <DeliveryAnalyticsPanel data={deliveryStats} layout="wide" />
        )}

        {activeTab === "customers" && <TopCustomersPanel data={topCustomers} />}

        {activeTab === "financial" && (
          <FinancialBreakdownPanel income={income} expense={expense} />
        )}
      </div>

      <ExportReportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        periodLabel={periodLabel}
        buildPayload={buildExportPayload}
        exportPdf={exportPdf}
      />

      <CustomPdfPreviewModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        title="Print report"
        subtitle={periodLabel}
        build={() => buildReportsPdf(pdfData)}
      />
    </div>
  );
};

export default ReportsPage;
