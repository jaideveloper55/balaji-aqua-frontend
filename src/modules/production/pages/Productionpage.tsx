import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Skeleton } from "antd";
import { useForm } from "react-hook-form";
import dayjs from "dayjs";
import { HiOutlineDownload, HiOutlinePlus, HiOutlineX, HiOutlineBell, HiOutlineArrowRight } from "react-icons/hi";
import { TbBuildingFactory2, TbChartPie, TbFlask } from "react-icons/tb";

import CustomPageHeader from "../../../components/common/CustomPageHeader";
import CustomTabs from "../../../components/common/CustomTabs";
import SearchInput from "../../../components/common/SearchInput";
import CustomSelect from "../../../components/common/CustomSelect";
import { errorNotification } from "../../../components/common/Notification";
import { useAuthStore } from "../../../store/auth.store";
import { downloadBlob } from "../../dashboard/utils/downloadBlob";
import { apiErrorMessage } from "../../delivery/api/Delivery.api";

import ProductionStatCards from "../components/Productionstatcards";
import ProductionBatchTable from "../components/Productionbatchtable";
import CostBreakdownPanel from "../components/Costbreakdownpanel";
import ProductionTrendPanel from "../components/Productiontrendpanel";
import QualityCheckPanel from "../components/categories/Qualitycheckpanel";
import AddProductionBatchModal from "../components/categories/Addproductionbatchmodal";
import AddQualityCheckModal from "../components/categories/Addqualitycheckmodal";
import HaltBatchModal from "../components/categories/Haltbatchmodal";
import ProductionDeleteModal from "../components/categories/Productiondeletemodal";

import {
  exportBatchesApi,
  getCheckableBatchesApi,
  getNextBatchNoApi,
  refreshProduction,
} from "../api/Production.api";
import {
  useBatches,
  useProductionActions,
  useProductionOverview,
  useQualityChecks,
  useQualityWithout,
} from "../hooks/useProduction";
import {
  QUALITY_COLORS,
  QUALITY_RANGES,
  SHIFT_OPTIONS,
  STATUS_OPTIONS,
} from "../constants/Production.constants";
import type {
  BatchFilters,
  BatchInput,
  CostBreakdown,
  ProductionBatch,
  QualityCheck,
  QualityCheckInput,
} from "../types/Production";

type TabKey = "overview" | "batches" | "quality";

const EMPTY_FILTERS: BatchFilters = { search: "", status: "", shift: "", page: 1, limit: 10 };
const RECENT: BatchFilters = { ...EMPTY_FILTERS, limit: 5 };
const CHECKS_PER_PAGE = 8;

const NO_COSTS: CostBreakdown = {
  rawWater: 0,
  electricity: 0,
  labor: 0,
  packaging: 0,
  chemicals: 0,
  maintenance: 0,
  others: 0,
};

const STANDARDS = [
  { label: "TDS", range: QUALITY_RANGES.tds, color: "#0EA5E9" },
  { label: "pH", range: QUALITY_RANGES.ph, color: "#10B981" },
  { label: "Temperature", range: QUALITY_RANGES.temperature, color: "#F59E0B" },
  { label: "Hardness", range: QUALITY_RANGES.hardness, color: "#8B5CF6" },
  { label: "Free chlorine", range: QUALITY_RANGES.chlorine, color: "#EC4899" },
];

const ProductionPage: React.FC = () => {
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const canDelete = role === "SUPER_ADMIN" || role === "ADMIN"; // same rule as the API

  // ── State ──────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState<TabKey>("overview");
  const [filters, setFilters] = useState<BatchFilters>(EMPTY_FILTERS);
  const [checkPage, setCheckPage] = useState(1);
  /** Which button is fetching what it needs before it can open or download. */
  const [busy, setBusy] = useState<"batch" | "check" | "export">();

  const [batchForm, setBatchForm] = useState<{ batch?: ProductionBatch; nextBatchNo: string }>();
  const [checkForm, setCheckForm] = useState<{
    check?: QualityCheck;
    batches: ProductionBatch[];
    batchNo?: string;
  }>();
  const [halting, setHalting] = useState<ProductionBatch>();
  const [deleting, setDeleting] = useState<ProductionBatch>();
  const [deletingCheck, setDeletingCheck] = useState<QualityCheck | null>(null);

  const { control, reset, formState: { errors } } = useForm({
    values: { status: filters.status, shift: filters.shift },
  });

  // ── Data ───────────────────────────────────────────────────────────────────
  const overview = useProductionOverview();
  const recent = useBatches(RECENT, tab === "overview");
  const batches = useBatches(filters, tab === "batches");
  const checks = useQualityChecks(checkPage, CHECKS_PER_PAGE, tab === "quality");
  const qualityAfterDelete = useQualityWithout(deletingCheck);
  const actions = useProductionActions();

  const stats = overview.data?.stats;
  const costBreakdown = overview.data?.costBreakdown ?? NO_COSTS;
  const monthlyCost = Object.values(costBreakdown).reduce((a, b) => a + b, 0);
  const running = stats?.activeBatches ?? 0;
  const qcPending = stats?.pendingQualityChecks ?? 0;
  const halted = stats?.haltedBatches ?? 0;
  const failed = [overview, recent, batches, checks].find((q) => q.isError);

  const activeFilters = [filters.search.trim(), filters.status, filters.shift].filter(Boolean).length;

  // ── Handlers ───────────────────────────────────────────────────────────────

  // Any filter change goes back to page 1 (page 3 of a smaller result would be empty).
  const patchFilters = (patch: Partial<BatchFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: 1 }));

  const clearFilters = () => {
    patchFilters({ search: "", status: "", shift: "" });
    reset({ status: "", shift: "" });
  };

  /** Shows the button as loading while `task` runs, and an error if it fails. */
  const withBusy = async (key: "batch" | "check" | "export", title: string, task: () => Promise<void>) => {
    setBusy(key);
    try {
      await task();
    } catch (err) {
      errorNotification(title, apiErrorMessage(err, "Please try again"));
    } finally {
      setBusy(undefined);
    }
  };

  const openNewBatch = () =>
    withBusy("batch", "Could not open the form", async () =>
      setBatchForm({ nextBatchNo: await getNextBatchNoApi() }),
    );

  /** New check: preselects the given batch, or the only one waiting. */
  const openCheck = (target: { check?: QualityCheck; batchNo?: string } = {}) =>
    withBusy("check", "Could not open the form", async () => {
      const list = await getCheckableBatchesApi();
      const waiting = list.filter((b) => b.quality === "pending");
      setCheckForm({
        ...target,
        batches: list,
        batchNo: target.batchNo ?? (waiting.length === 1 ? waiting[0].batchNo : undefined),
      });
    });

  /** Downloads what the Batches tab shows; from the other tabs, every batch. */
  const handleExport = () =>
    withBusy("export", "Could not export", async () => {
      const blob = await exportBatchesApi(tab === "batches" ? filters : {});
      downloadBlob(blob, `production_${dayjs().format("YYYY-MM-DD")}.csv`);
    });

  // Forms stay open if saving fails, so nothing typed is lost.
  const handleSaveBatch = (input: BatchInput) =>
    actions.saveBatch.mutate(
      { id: batchForm?.batch?.id, input },
      { onSuccess: () => setBatchForm(undefined) },
    );

  const handleSaveCheck = (input: QualityCheckInput) =>
    actions.saveCheck.mutate(
      { id: checkForm?.check?.id, input },
      {
        onSuccess: () => {
          setCheckForm(undefined);
          setTab("quality");
        },
      },
    );

  const tableHandlers = {
    onComplete: (b: ProductionBatch) => actions.completeBatch.mutate(b),
    onHalt: setHalting,
    onResume: (b: ProductionBatch) => actions.resumeBatch.mutate(b),
    onQualityCheck: (b: ProductionBatch) => openCheck({ batchNo: b.batchNo }),
    onEdit: (batch: ProductionBatch) => setBatchForm({ batch, nextBatchNo: "" }),
    onDelete: canDelete ? setDeleting : undefined,
    onAdd: openNewBatch,
  };

  const tabs = [
    { key: "overview", label: "Overview", icon: <TbChartPie size={15} /> },
    { key: "batches", label: stats ? `Batches (${stats.totalBatches})` : "Batches", icon: <TbBuildingFactory2 size={15} /> },
    { key: "quality", label: stats ? `Quality (${stats.totalQualityChecks})` : "Quality", icon: <TbFlask size={15} /> },
  ];

  const attention = [
    qcPending > 0 && {
      key: "qc",
      text: `${qcPending} finished batch${qcPending === 1 ? " is" : "es are"} waiting for a quality check`,
      action: "Add check",
      onClick: () => openCheck(),
    },
    halted > 0 && {
      key: "halted",
      text: `${halted} batch${halted === 1 ? " is" : "es are"} halted`,
      action: "Show",
      onClick: () => {
        setTab("batches");
        setFilters({ ...EMPTY_FILTERS, status: "halted" });
      },
    },
  ].filter(Boolean) as { key: string; text: string; action: string; onClick: () => void }[];

  return (
    <div className="flex flex-col gap-6">
      <CustomPageHeader
        icon={<TbBuildingFactory2 className="text-white" size={22} />}
        title="Production"
        subtitle={
          stats
            ? `${running} batch${running === 1 ? "" : "es"} running now · plan, run and quality-check every batch`
            : "Plan, run and quality-check every batch"
        }
        actions={
          <>
            <Button
              icon={<HiOutlineDownload size={15} />}
              loading={busy === "export"}
              disabled={!stats?.totalBatches}
              onClick={handleExport}
              className="!rounded-xl !h-9"
            >
              Export
            </Button>
            <Button
              type="primary"
              icon={<HiOutlinePlus size={15} />}
              loading={busy === "batch"}
              onClick={openNewBatch}
              className="!rounded-xl !h-9 !font-semibold"
            >
              New Batch
            </Button>
          </>
        }
      />

      {failed && (
        <Alert
          type="error"
          showIcon
          title="Couldn't load the production data"
          description={apiErrorMessage(failed.error, "Please check your connection and try again")}
          action={<Button onClick={() => refreshProduction(queryClient)}>Try again</Button>}
          className="!rounded-2xl"
        />
      )}

      <ProductionStatCards stats={stats} monthlyCost={monthlyCost} />

      {attention.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          {attention.map((a) => (
            <div
              key={a.key}
              className="flex-1 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3"
            >
              <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <HiOutlineBell size={18} />
              </span>
              <p className="flex-1 text-sm font-semibold text-amber-900">{a.text}</p>
              <Button onClick={a.onClick} className="!rounded-xl" icon={<HiOutlineArrowRight size={14} />} iconPlacement="end">
                {a.action}
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="max-w-xl">
        <CustomTabs items={tabs} activeKey={tab} onChange={(k) => setTab(k as TabKey)} />
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {overview.data ? (
            <>
              <div className="lg:col-span-2">
                <ProductionTrendPanel data={overview.data.trends} />
              </div>
              <CostBreakdownPanel breakdown={costBreakdown} />
            </>
          ) : (
            overview.isLoading && (
              <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5">
                <Skeleton active paragraph={{ rows: 6 }} />
              </div>
            )
          )}
          {/* When a load fails, the alert above says so. Don't show it as "no batches". */}
          <div hidden={recent.isLoadingError} className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-[15px] font-bold text-slate-800">Recent batches</h3>
                <p className="text-xs text-slate-500 mt-0.5">The last five runs</p>
              </div>
              <Button type="link" onClick={() => setTab("batches")} className="!font-semibold !px-0">
                View all batches →
              </Button>
            </div>
            <ProductionBatchTable
              data={recent.data?.data ?? []}
              loading={recent.isLoading}
              compact
              {...tableHandlers}
            />
          </div>
        </div>
      )}

      {tab === "batches" && (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center gap-3">
            <SearchInput
              value={filters.search}
              onChange={(search) => patchFilters({ search })}
              placeholder="Search batch, product or operator…"
            />
            <div className="w-[160px]">
              <CustomSelect
                name="status"
                control={control}
                errors={errors}
                placeholder="All statuses"
                options={STATUS_OPTIONS}
                onChange={(v) => patchFilters({ status: (v || "") as BatchFilters["status"] })}
              />
            </div>
            <div className="w-[200px]">
              <CustomSelect
                name="shift"
                control={control}
                errors={errors}
                placeholder="All shifts"
                options={SHIFT_OPTIONS}
                onChange={(v) => patchFilters({ shift: (v || "") as BatchFilters["shift"] })}
              />
            </div>
            {activeFilters > 0 && (
              <Button
                type="text"
                icon={<HiOutlineX size={14} />}
                onClick={clearFilters}
                className="!flex !items-center !text-slate-500 hover:!text-slate-800 !rounded-lg ml-auto"
              >
                Clear {activeFilters > 1 ? `${activeFilters} filters` : "filter"}
              </Button>
            )}
          </div>
          <div hidden={batches.isLoadingError} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <ProductionBatchTable
              data={batches.data?.data ?? []}
              loading={batches.isLoading || batches.isPlaceholderData}
              paging={{ ...filters, total: batches.data?.pagination.total ?? 0 }}
              onPagingChange={(next) => setFilters((f) => ({ ...f, ...next }))}
              onClearFilters={activeFilters > 0 ? clearFilters : undefined}
              {...tableHandlers}
            />
          </div>
        </>
      )}

      {tab === "quality" && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div hidden={checks.isLoadingError} className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-[15px] font-bold text-slate-800">Quality checks</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Readings per batch. Red values are outside the safe range.
                </p>
              </div>
              <Button
                type="primary"
                icon={<HiOutlinePlus size={15} />}
                loading={busy === "check"}
                onClick={() => openCheck()}
                className="!rounded-xl !h-9 !font-semibold"
              >
                Add quality check
              </Button>
            </div>
            <QualityCheckPanel
              data={checks.data?.data ?? []}
              loading={checks.isLoading || checks.isPlaceholderData}
              paging={{
                page: checkPage,
                limit: CHECKS_PER_PAGE,
                total: checks.data?.pagination.total ?? 0,
              }}
              onPageChange={setCheckPage}
              onAdd={() => openCheck()}
              onEdit={(check) => openCheck({ check })}
              onDelete={canDelete ? setDeletingCheck : undefined}
            />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 h-fit">
            <h3 className="text-[15px] font-bold text-slate-800">Safe ranges</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">Water used in production</p>
            <ul className="space-y-2">
              {STANDARDS.map((s) => (
                <li key={s.label} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                    {s.label}
                  </span>
                  <span className="text-xs font-bold text-slate-600 tabular-nums">
                    {s.range.min}–{s.range.max} {s.range.unit}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11px] text-slate-500">Based on IS 10500 drinking-water limits.</p>
          </div>
        </div>
      )}

      {/* Mounted only while open, so every open starts with a clean form. */}
      {batchForm && (
        <AddProductionBatchModal
          open
          onClose={() => setBatchForm(undefined)}
          batch={batchForm.batch}
          nextBatchNo={batchForm.nextBatchNo}
          saving={actions.saveBatch.isPending}
          onSubmit={handleSaveBatch}
        />
      )}

      {checkForm && (
        <AddQualityCheckModal
          open
          onClose={() => setCheckForm(undefined)}
          check={checkForm.check}
          batches={checkForm.batches}
          initialBatchNo={checkForm.batchNo}
          saving={actions.saveCheck.isPending}
          onSubmit={handleSaveCheck}
        />
      )}

      {halting && (
        <HaltBatchModal
          batch={halting}
          saving={actions.haltBatch.isPending}
          onClose={() => setHalting(undefined)}
          onConfirm={(reason) =>
            actions.haltBatch.mutate(
              { batch: halting, reason },
              { onSuccess: () => setHalting(undefined) },
            )
          }
        />
      )}

      {deleting && (
        <ProductionDeleteModal
          open
          itemType="Batch"
          itemName={deleting.batchNo}
          effects={[
            { label: "Remove the batch of", value: deleting.product },
            { label: "Remove units produced", value: deleting.producedUnits.toLocaleString("en-IN") },
            {
              label: "Remove its quality checks",
              value: deleting.qualityCheckCount,
            },
          ]}
          deleting={actions.deleteBatch.isPending}
          onConfirm={() =>
            actions.deleteBatch.mutate(deleting, {
              onSuccess: () => {
                setDeleting(undefined);
                // Deleting the only row of the last page would leave that page empty
                if (batches.data?.data.length === 1)
                  setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }));
              },
            })
          }
          onClose={() => setDeleting(undefined)}
        />
      )}

      {deletingCheck && (
        <ProductionDeleteModal
          open
          itemType="Quality Check"
          itemName={deletingCheck.batchNo}
          effects={[
            {
              label: "Remove the readings from",
              value: new Date(deletingCheck.date).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
            },
            { label: "Remove the result", value: QUALITY_COLORS[deletingCheck.result].label },
            {
              label: "Change the batch's quality to",
              value: qualityAfterDelete ? QUALITY_COLORS[qualityAfterDelete].label : "…",
            },
          ]}
          deleting={actions.deleteCheck.isPending}
          onConfirm={() =>
            actions.deleteCheck.mutate(deletingCheck, {
              onSuccess: () => {
                setDeletingCheck(null);
                // Same for the last page of checks
                if (checks.data?.data.length === 1) setCheckPage((n) => Math.max(1, n - 1));
              },
            })
          }
          onClose={() => setDeletingCheck(null)}
        />
      )}
    </div>
  );
};

export default ProductionPage;
