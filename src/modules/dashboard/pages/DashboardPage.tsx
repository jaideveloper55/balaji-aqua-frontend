import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import dayjs, { Dayjs } from "dayjs";
import { Button, Skeleton } from "antd";
import { HiOutlineCalendar, HiOutlineX, HiOutlineRefresh, HiOutlineDownload } from "react-icons/hi";

import CustomPageHeader from "../../../components/common/CustomPageHeader";
import CustomDateRange from "../../../components/common/CustomDateRange";
import { useOrgConfig } from "../../../config/OrgThemeContext";
import { useAuthStore } from "../../../store/auth.store";

import Smartalertstrip from "../components/Smartalertstrip";
import Dashboardkpicards from "../components/Dashboardkpicards";
import SalesTrendPanel from "../components/Salestrendpanel";
import Outstandingdonutpanel from "../components/Outstandingdonutpanel";
import Paymentmodepanel from "../components/Paymentmodepanel";
import Outstandingcustomerspanel from "../components/Outstandingcustomerspanel";
import Stocklevelspanel from "../components/Stocklevelspanel";
import TodayEventsPanel from "../components/Todayeventspanel";
import Quickactionsfooter from "../components/Quickactionsfooter";
import DashboardExportModal from "../components/DashboardExportModal";
import { getDashboardSummaryApi } from "../api/Dashboard.api";
import { getEventOrdersApi } from "../../events/api/Events.api";
import type { DashboardSummary, SmartAlert, TodayEvent } from "../types/Dashboard";
import type { OutstandingBucket } from "../components/Outstandingdonutpanel";
import type { PaymentModeData } from "../components/Paymentmodepanel";

/** Local date — computed on every render so a tab left open past midnight moves on. */
const todayISO = () => dayjs().format("YYYY-MM-DD");

const greeting = () => {
  const h = dayjs().hour();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const shortDate = (iso: string) => dayjs(iso).format("D MMM");

const periodLabelFor = (from: string, to: string, today: string) => {
  if (from === to) return from === today ? "today" : `on ${shortDate(from)}`;
  return `${shortDate(from)} – ${shortDate(to)}`;
};

const EVENT_TYPE_LABEL: Record<string, TodayEvent["type"]> = {
  WEDDING: "Wedding",
  ENGAGEMENT: "Engagement",
  BIRTHDAY: "Birthday",
  CORPORATE: "Corporate",
  RELIGIOUS: "Religious",
  HOUSE_WARMING: "House Warming",
  OTHER: "Other",
};

interface EventOrderListItem {
  id: string;
  eventType: string;
  customerName: string;
  deliveryTime: string;
  venueName: string;
  status: string;
}

const PanelSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="bg-white rounded-2xl border border-slate-200 p-5">
    <Skeleton active avatar={{ shape: "square", size: "small" }} paragraph={{ rows }} />
  </div>
);

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { logoIcon: LogoIcon } = useOrgConfig();
  const firstName = useAuthStore((s) => s.user?.firstName?.trim());
  const today = todayISO();

  const { control, reset, formState: { errors } } = useForm({
    defaultValues: { dashboardDateRange: [dayjs(), dayjs()] as [Dayjs, Dayjs] },
  });

  // null = follow today (also after midnight); otherwise a picked range.
  const [picked, setPicked] = useState<{ from: string; to: string } | null>(null);
  const from = picked?.from ?? today;
  const to = picked?.to ?? today;
  const isToday = from === today && to === today;
  const periodLabel = periodLabelFor(from, to, today);

  const resetToToday = () => {
    reset({ dashboardDateRange: [dayjs(), dayjs()] });
    setPicked(null);
  };

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (!dates || !dates[0] || !dates[1]) return resetToToday();
    setPicked({ from: dates[0].format("YYYY-MM-DD"), to: dates[1].format("YYYY-MM-DD") });
  };

  const { data, isLoading, isFetching, isError, refetch } = useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary", from, to],
    queryFn: () => getDashboardSummaryApi({ dateFrom: from, dateTo: to }).then((res) => res.data),
    staleTime: 1000 * 60,
  });

  const { data: eventOrders, isLoading: eventsLoading } = useQuery<EventOrderListItem[]>({
    queryKey: ["today-events", today],
    queryFn: () =>
      getEventOrdersApi({ dateFrom: today, dateTo: today }).then(
        (res) => res.data.data as EventOrderListItem[],
      ),
    staleTime: 1000 * 60,
  });

  const [exportOpen, setExportOpen] = useState(false);

  const todayEvents: TodayEvent[] = (eventOrders ?? [])
    .filter((e) => e.status !== "DRAFT" && e.status !== "CANCELLED")
    .map((e) => ({
      id: e.id,
      type: EVENT_TYPE_LABEL[e.eventType] ?? "Other",
      customer: e.customerName,
      time: e.deliveryTime,
      venue: e.venueName,
    }));

  const kpis = data?.kpis;
  const risk = data?.buckets ?? { highRisk: 0, medium: 0, recent: 0 };
  const paymentSlices = data?.paymentMode ?? [];

  const riskChartData: OutstandingBucket[] = [
    { name: "High Risk (>15d)", value: risk.highRisk, color: "#dc2626" },
    { name: "Medium (1-15d)", value: risk.medium, color: "#d97706" },
    { name: "Recent", value: risk.recent, color: "#059669" },
  ];

  const paymentModeChartData: PaymentModeData = {
    cash: paymentSlices.find((m) => m.name === "CASH")?.value ?? 0,
    upi: paymentSlices.find((m) => m.name === "UPI")?.value ?? 0,
    card: paymentSlices.find((m) => m.name === "CARD")?.value ?? 0,
    bank: paymentSlices.find((m) => m.name === "BANK_TRANSFER")?.value ?? 0,
  };

  const toOutstanding = () => navigate("/admin/billing-pos?tab=outstanding");
  const toInventory = () => navigate("/admin/inventory");

  const alerts: SmartAlert[] = [];
  if (kpis) {
    if (kpis.totalOutstanding > 0)
      alerts.push({ label: `₹${kpis.totalOutstanding.toLocaleString("en-IN")} outstanding`, color: "red", onClick: toOutstanding });
    if (kpis.customersWithDues > 0)
      alerts.push({ label: `${kpis.customersWithDues} customer${kpis.customersWithDues === 1 ? "" : "s"} with dues`, color: "amber", onClick: toOutstanding });
    if (kpis.lowStockCount > 0)
      alerts.push({ label: `${kpis.lowStockCount} low stock item${kpis.lowStockCount === 1 ? "" : "s"}`, color: "amber", onClick: toInventory });
    if (kpis.outOfStockCount > 0)
      alerts.push({ label: `${kpis.outOfStockCount} out of stock`, color: "red", onClick: toInventory });
  }

  const subtitle = [
    dayjs().format("dddd, D MMMM YYYY"),
    alerts.length > 0 ? `${alerts.length} thing${alerts.length === 1 ? "" : "s"} need${alerts.length === 1 ? "s" : ""} your attention` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const header = (
    <CustomPageHeader
      icon={<LogoIcon className="text-white" size={20} />}
      title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
      subtitle={subtitle}
      actions={
        <>
          <Button
            icon={<HiOutlineRefresh size={15} className={isFetching ? "animate-spin" : ""} />}
            onClick={() => refetch()}
            disabled={isFetching}
            className="!rounded-xl !h-9"
          >
            Refresh
          </Button>
          <Button
            type="primary"
            icon={<HiOutlineDownload size={15} />}
            onClick={() => setExportOpen(true)}
            className="!rounded-xl !h-9 !font-semibold"
          >
            Export
          </Button>
        </>
      }
    />
  );

  if (isError) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <div className="flex flex-col items-center justify-center py-20 gap-3 bg-white rounded-2xl border border-slate-200">
          <p className="text-slate-700 font-semibold">Couldn't load the dashboard</p>
          <p className="text-sm text-slate-500">Check your connection, then try again.</p>
          <Button type="primary" onClick={() => refetch()} className="!rounded-xl mt-1">
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {header}

      {/* ─── Date filter bar ─── */}
      <div
        className={`flex items-center gap-3 flex-wrap px-4 py-3 rounded-2xl border transition-colors ${
          isToday ? "bg-white border-slate-200" : "bg-[var(--brand-soft)] border-[color:var(--brand-primary)]/30"
        }`}
      >
        <div
          className={`flex items-center justify-center w-9 h-9 rounded-xl ${
            isToday
              ? "bg-slate-50 text-slate-500 border border-slate-200"
              : "bg-[var(--brand-primary)] text-[color:var(--brand-on-primary)]"
          }`}
        >
          <HiOutlineCalendar size={18} />
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Showing</div>
          <div className="text-sm font-semibold text-slate-800">
            {isToday ? (
              <span className="inline-flex items-center gap-1.5">
                Today, live
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </span>
            ) : (
              `${dayjs(from).format("D MMM YYYY")} → ${dayjs(to).format("D MMM YYYY")}`
            )}
          </div>
        </div>
        <div className="w-full sm:w-auto sm:min-w-[280px]">
          <CustomDateRange
            name="dashboardDateRange"
            control={control}
            errors={errors}
            placeholder={["From", "To"]}
            disableFuture
            onChange={handleDateChange}
          />
        </div>
        {!isToday && (
          <Button icon={<HiOutlineX size={14} />} onClick={resetToToday} className="!rounded-xl !h-9">
            Back to today
          </Button>
        )}
      </div>

      {alerts.length > 0 && <Smartalertstrip alerts={alerts} />}

      <Dashboardkpicards data={kpis} periodLabel={periodLabel} loading={isLoading} />

      <SalesTrendPanel from={from} to={to} today={today} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {isLoading ? (
          <>
            <PanelSkeleton rows={6} />
            <PanelSkeleton rows={6} />
          </>
        ) : (
          <>
            <Outstandingdonutpanel buckets={riskChartData} totalOutstanding={kpis?.totalOutstanding ?? 0} />
            <Paymentmodepanel data={paymentModeChartData} periodLabel={periodLabel} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {isLoading ? (
          <>
            <PanelSkeleton />
            <PanelSkeleton />
          </>
        ) : (
          <>
            <Outstandingcustomerspanel customers={data?.dueCustomers ?? []} totalWithDues={kpis?.customersWithDues ?? 0} />
            <Stocklevelspanel items={data?.stockRows ?? []} />
          </>
        )}
      </div>

      {eventsLoading ? (
        <PanelSkeleton rows={2} />
      ) : (
        <TodayEventsPanel events={todayEvents} onViewAll={() => navigate("/admin/event-orders")} />
      )}

      <Quickactionsfooter />

      <DashboardExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
    </div>
  );
};

export default DashboardPage;
