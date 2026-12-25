import React, { useMemo, useState } from "react";
import { Alert, Button, Skeleton } from "antd";
import type { Dayjs } from "dayjs";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import {
  HiOutlineBell,
  HiOutlineChartBar,
  HiOutlineClock,
  HiOutlineDownload,
  HiOutlinePlus,
  HiOutlineUsers,
  HiOutlineX,
} from "react-icons/hi";
import { TbBottle } from "react-icons/tb";
import CustomDateRange from "../../../components/common/CustomDateRange";
import CustomPageHeader from "../../../components/common/CustomPageHeader";
import CustomSelect from "../../../components/common/CustomSelect";
import CustomTabs from "../../../components/common/CustomTabs";
import SearchInput from "../../../components/common/SearchInput";
import { errorNotification } from "../../../components/common/Notification";
import { useAuthStore } from "../../../store/auth.store";
import { apiErrorMessage } from "../../delivery/api/Delivery.api";
import { getJarHistoryApi, refreshJars } from "../api/JarTracking.api";
import CustomerJarModal from "../components/CustomerJarModal";
import CustomerJarTable from "../components/CustomerJarTable";
import DeleteJarEntryModal from "../components/DeleteJarEntryModal";
import JarHistoryTable from "../components/JarHistoryTable";
import JarInsights from "../components/JarInsights";
import JarStatCards from "../components/JarStatCards";
import RecordJarsModal from "../components/RecordJarsModal";
import { ENTRY_OPTIONS, OVERDUE_DAYS, STATUS_META, STATUS_OPTIONS } from "../constants/jarConstants";
import {
  useJarActions,
  useJarCustomers,
  useJarHistory,
  useJarOverview,
} from "../hooks/useJarTracking";
import type { JarEntry } from "../types/JarTracking";
import { jars } from "../utils/jarFormat";
import { exportCustomerJars, exportJarHistory } from "../utils/jarPdf";

type TabKey = "customers" | "history" | "insights";

interface Filters {
  search: string;
  status: string;
  area: string;
  type: string;
  dates: [Dayjs | null, Dayjs | null] | null;
}

const NO_FILTERS: Filters = { search: "", status: "", area: "", type: "", dates: null };

const FIRST_PAGE = { page: 1, limit: 10 };
const MAX_EXPORT_ROWS = 1000; // the API's limit for one call

const TABS = [
  { key: "customers", label: "Customers", icon: <HiOutlineUsers size={15} /> },
  { key: "history", label: "History", icon: <HiOutlineClock size={15} /> },
  { key: "insights", label: "Insights", icon: <HiOutlineChartBar size={15} /> },
];

const JarTrackingPage: React.FC = () => {
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const canDelete = role === "SUPER_ADMIN" || role === "ADMIN"; // same rule as the API

  const [tab, setTab] = useState<TabKey>("customers");
  const [recording, setRecording] = useState<{ customerId?: string }>();
  const [openCustomerId, setOpenCustomerId] = useState<string>();
  const [deleting, setDeleting] = useState<JarEntry>();
  const [exporting, setExporting] = useState(false);
  const [paging, setPaging] = useState(FIRST_PAGE);

  const { control, reset, setValue, formState: { errors } } = useForm<Filters>({
    defaultValues: NO_FILTERS,
  });
  const filters = { ...NO_FILTERS, ...useWatch({ control }) } as Filters;

  // ── Data ───────────────────────────────────────────────────────────────────
  const overview = useJarOverview();
  const customers = useJarCustomers();
  const [from, to] = filters.dates ?? [];
  const historyFilters = {
    search: filters.search,
    type: filters.type ?? "", // the select clears to undefined
    dateFrom: from?.format("YYYY-MM-DD"),
    dateTo: to?.format("YYYY-MM-DD"),
  };
  const history = useJarHistory({ ...historyFilters, ...paging }, tab === "history");
  const { saveEntries, deleteEntry } = useJarActions();

  const totals = overview.data?.totals;
  const failed = [overview, customers, history].find((q) => q.isError);
  // Most urgent first
  const customerRows = useMemo(
    () =>
      [...(customers.data ?? [])].sort(
        (a, b) => STATUS_META[a.status].order - STATUS_META[b.status].order || b.held - a.held,
      ),
    [customers.data],
  );
  const areaOptions = [...new Set(customerRows.map((c) => c.area).filter(Boolean))]
    .sort()
    .map((area) => ({ value: area, label: area }));

  const overdue = customerRows.filter((c) => c.status === "overdue");
  const overdueJars = overdue.reduce((sum, c) => sum + c.held, 0);
  const openCustomer = customerRows.find((c) => c.id === openCustomerId);

  const query = filters.search.trim().toLowerCase();
  const matches = (...values: (string | undefined)[]) =>
    !query || values.some((v) => v?.toLowerCase().includes(query));

  const visibleCustomers = customerRows.filter(
    (c) =>
      matches(c.name, c.area, c.phone) &&
      (!filters.status || c.status === filters.status) &&
      (!filters.area || c.area === filters.area),
  );
  const filtered =
    !!query || (tab === "customers" ? !!(filters.status || filters.area) : !!(filters.type || filters.dates));

  // ── Handlers ───────────────────────────────────────────────────────────────
  const clearFilters = () => {
    reset(NO_FILTERS);
    setPaging(FIRST_PAGE);
  };
  const toFirstPage = () => setPaging((p) => ({ ...p, page: 1 }));

  const changeTab = (key: string) => {
    clearFilters();
    setTab(key as TabKey);
  };

  const showOverdue = () => {
    setTab("customers");
    reset({ ...NO_FILTERS, status: "overdue" });
  };

  const handleDelete = () => {
    if (!deleting) return;
    deleteEntry.mutate(deleting, {
      onSettled: () => setDeleting(undefined),
      // Deleting the only row of the last page would leave that page empty
      onSuccess: () => {
        if (history.data?.data.length === 1) setPaging((p) => ({ ...p, page: Math.max(1, p.page - 1) }));
      },
    });
  };

  /** Downloads what the open tab shows. */
  const handleExport = async () => {
    if (!totals) return;
    setExporting(true);
    try {
      if (tab === "history") {
        const all = await getJarHistoryApi({ ...historyFilters, page: 1, limit: MAX_EXPORT_ROWS });
        await exportJarHistory(all.data, all.pagination.total, totals);
      } else await exportCustomerJars(tab === "customers" ? visibleCustomers : customerRows, totals);
    } catch (err) {
      errorNotification("Could not export", apiErrorMessage(err, "Please try again"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <CustomPageHeader
        icon={<TbBottle className="text-white" size={22} />}
        title="Jar Tracking"
        subtitle="See where every jar is, and who needs to return them"
        actions={
          <>
            <Button
              icon={<HiOutlineDownload size={15} />}
              loading={exporting}
              disabled={!totals || !customers.data}
              onClick={handleExport}
              className="!rounded-xl !h-9"
            >
              Export
            </Button>
            <Button
              type="primary"
              icon={<HiOutlinePlus size={15} />}
              disabled={!totals || !customers.data}
              onClick={() => setRecording({})}
              className="!rounded-xl !h-9 !font-semibold"
            >
              Record jars
            </Button>
          </>
        }
      />

      {failed && (
        <Alert
          type="error"
          showIcon
          title="Couldn't load the jar data"
          description={apiErrorMessage(failed.error, "Please check your connection and try again")}
          action={<Button onClick={() => refreshJars(queryClient)}>Try again</Button>}
          className="!rounded-2xl"
        />
      )}

      {/* First use, or jars given out before the stock was entered. */}
      {totals && (totals.owned === 0 || totals.inPlant < 0) && (
        <Alert
          type="info"
          showIcon
          title="Add the jars you own"
          description={
            totals.withCustomers > 0
              ? `Customers already hold ${jars(totals.withCustomers)}. Under Record jars → New jars, add every jar you own, including those.`
              : "Under Record jars → New jars, enter how many jars you own. Then you can record deliveries."
          }
          className="!rounded-2xl"
        />
      )}

      <JarStatCards totals={totals} customersHolding={customerRows.filter((c) => c.held > 0).length} />

      {overdue.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
          <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <HiOutlineBell size={18} />
          </span>
          <p className="flex-1 min-w-[180px] text-sm font-semibold text-amber-900">
            {overdue.length} {overdue.length === 1 ? "customer has" : "customers have"} kept{" "}
            {jars(overdueJars)} for {OVERDUE_DAYS} days or more
          </p>
          <Button onClick={showOverdue} className="!rounded-xl">
            Show overdue
          </Button>
        </div>
      )}

      <div className="w-full max-w-xl">
        <CustomTabs items={TABS} activeKey={tab} onChange={changeTab} />
      </div>

      {tab === "insights" ? (
        overview.data ? (
          <JarInsights daily={overview.data.daily} drivers={overview.data.drivers} />
        ) : (
          overview.isLoading && <Skeleton active paragraph={{ rows: 6 }} />
        )
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-slate-100">
            <SearchInput
              value={filters.search}
              onChange={(search) => {
                setValue("search", search);
                toFirstPage();
              }}
              placeholder={tab === "customers" ? "Search customer or area…" : "Search customer, driver or note…"}
              expandOnFocus={false}
              className="sm:!w-64"
            />
            {tab === "customers" ? (
              <>
                <div className="w-[calc(50%-6px)] sm:w-40">
                  <CustomSelect
                    key="status"
                    name="status"
                    control={control}
                    errors={errors}
                    placeholder="All statuses"
                    options={STATUS_OPTIONS}
                  />
                </div>
                <div className="w-[calc(50%-6px)] sm:w-44">
                  <CustomSelect
                    key="area"
                    name="area"
                    control={control}
                    errors={errors}
                    placeholder="All areas"
                    options={areaOptions}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="w-full sm:w-40">
                  <CustomSelect
                    key="type"
                    name="type"
                    control={control}
                    errors={errors}
                    placeholder="All types"
                    options={ENTRY_OPTIONS}
                    onChange={toFirstPage}
                  />
                </div>
                <div className="w-full sm:w-64">
                  <CustomDateRange
                    name="dates"
                    control={control}
                    errors={errors}
                    disableFuture
                    onChange={toFirstPage}
                  />
                </div>
              </>
            )}
            {filtered && (
              <Button
                type="text"
                icon={<HiOutlineX size={14} />}
                onClick={clearFilters}
                className="!text-slate-600 !rounded-lg sm:ml-auto"
              >
                Clear filters
              </Button>
            )}
          </div>
          {tab === "customers" ? (
            <CustomerJarTable
              rows={visibleCustomers}
              loading={customers.isLoading}
              filtered={filtered}
              onOpen={(row) => setOpenCustomerId(row.id)}
              onRecord={(row) => setRecording({ customerId: row.id })}
              onClearFilters={clearFilters}
            />
          ) : (
            <JarHistoryTable
              rows={history.data?.data ?? []}
              loading={history.isLoading || history.isPlaceholderData}
              filtered={filtered}
              paging={{ ...paging, total: history.data?.pagination.total ?? 0 }}
              onPagingChange={setPaging}
              onDelete={canDelete ? setDeleting : undefined}
              onClearFilters={clearFilters}
            />
          )}
        </div>
      )}

      {/* Mounted only while open, so every open starts with a clean form. */}
      {openCustomer && (
        <CustomerJarModal
          customer={openCustomer}
          onClose={() => setOpenCustomerId(undefined)}
          onRecord={() => {
            setOpenCustomerId(undefined);
            setRecording({ customerId: openCustomer.id });
          }}
        />
      )}
      {recording && overview.data && (
        <RecordJarsModal
          customers={customerRows}
          drivers={overview.data.drivers}
          inPlant={overview.data.totals.inPlant}
          initialCustomerId={recording.customerId}
          onSave={saveEntries.mutateAsync}
          saving={saveEntries.isPending}
          onClose={() => setRecording(undefined)}
        />
      )}
      {deleting && (
        <DeleteJarEntryModal
          row={deleting}
          deleting={deleteEntry.isPending}
          onClose={() => setDeleting(undefined)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};

export default JarTrackingPage;
