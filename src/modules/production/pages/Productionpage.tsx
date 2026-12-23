import React, { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Button, Modal } from "antd";
import { useForm } from "react-hook-form";
import { HiOutlineDownload, HiOutlinePlus, HiOutlineX, HiOutlineBell, HiOutlineArrowRight } from "react-icons/hi";
import { TbBuildingFactory2, TbChartPie, TbFlask } from "react-icons/tb";

import CustomPageHeader from "../../../components/common/CustomPageHeader";
import CustomTabs from "../../../components/common/CustomTabs";
import SearchInput from "../../../components/common/SearchInput";
import CustomSelect from "../../../components/common/CustomSelect";
import { successNotification } from "../../../components/common/Notification";
import { useOrgConfig } from "../../../config/OrgThemeContext";

import ProductionStatCards from "../components/Productionstatcards";
import ProductionBatchTable from "../components/Productionbatchtable";
import CostBreakdownPanel from "../components/Costbreakdownpanel";
import ProductionTrendPanel from "../components/Productiontrendpanel";
import QualityCheckPanel from "../components/categories/Qualitycheckpanel";
import AddProductionBatchModal from "../components/categories/Addproductionbatchmodal";

import { useProduction } from "../hooks/useProduction";
import {
  PRODUCTION_ORG_ID,
  QUALITY_RANGES,
  SHIFT_OPTIONS,
  STATUS_OPTIONS,
} from "../constants/Production.constants";
import type {
  BatchFilters,
  NewBatchInput,
  ProductionBatch,
} from "../types/Production";

type TabKey = "overview" | "batches" | "quality";

const EMPTY_FILTERS: BatchFilters = { search: "", status: "", shift: "" };

const STANDARDS = [
  { label: "TDS", range: QUALITY_RANGES.tds, color: "#0EA5E9" },
  { label: "pH", range: QUALITY_RANGES.ph, color: "#10B981" },
  { label: "Temperature", range: QUALITY_RANGES.temperature, color: "#F59E0B" },
  { label: "Hardness", range: QUALITY_RANGES.hardness, color: "#8B5CF6" },
  { label: "Free chlorine", range: QUALITY_RANGES.chlorine, color: "#EC4899" },
];

const nextBatchNumber = (batches: ProductionBatch[]) => {
  const year = new Date().getFullYear();
  const max = batches.reduce((m, b) => {
    const n = Number(b.batchNo.split("-").pop());
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `BATCH-${year}-${String(max + 1).padStart(4, "0")}`;
};

const ProductionPage: React.FC = () => {
  const { id: orgId } = useOrgConfig();
  const { stats, costBreakdown, batches: initialBatches, qualityChecks, trends } =
    useProduction();

  // Local state stands in for the API until the backend is ready.
  const [batches, setBatches] = useState<ProductionBatch[]>(initialBatches);
  const [tab, setTab] = useState<TabKey>("overview");
  const [filters, setFilters] = useState<BatchFilters>(EMPTY_FILTERS);
  const [addOpen, setAddOpen] = useState(false);
  const [addSession, setAddSession] = useState(0);

  const { control, reset, formState: { errors } } = useForm({
    values: { status: filters.status, shift: filters.shift },
  });

  const running = batches.filter((b) => b.status === "in_progress");
  const qcPending = batches.filter((b) => b.status === "completed" && b.quality === "pending");
  const halted = batches.filter((b) => b.status === "halted");
  const monthlyCost = Object.values(costBreakdown).reduce((a, b) => a + b, 0);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return batches.filter(
      (b) =>
        (!q || [b.batchNo, b.product, b.operator].some((f) => f.toLowerCase().includes(q))) &&
        (!filters.status || b.status === filters.status) &&
        (!filters.shift || b.shift === filters.shift),
    );
  }, [batches, filters]);

  const activeFilters = [filters.search.trim(), filters.status, filters.shift].filter(Boolean).length;

  // Production is a beverage-plant module only.
  if (orgId !== PRODUCTION_ORG_ID) return <Navigate to="/admin/dashboard" replace />;

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    reset({ status: "", shift: "" });
  };

  const openAdd = () => {
    setAddSession((n) => n + 1);
    setAddOpen(true);
  };

  const handleCreate = (input: NewBatchInput) => {
    const batch: ProductionBatch = {
      id: `${Date.now()}`,
      batchNo: input.batchNo,
      date: input.date,
      shift: input.shift,
      product: input.product,
      productCategory: input.product.includes("Jar") ? "jar" : input.product.includes("Cup") ? "can" : "bottle",
      targetUnits: input.targetUnits,
      producedUnits: 0,
      wastageUnits: 0,
      inputLitres: input.inputLitres,
      outputLitres: 0,
      totalCost: input.estimatedCost,
      costPerUnit: input.estimatedCost / input.targetUnits,
      status: "in_progress",
      quality: "pending",
      operator: input.operator,
      startTime: new Date().toTimeString().slice(0, 5),
      remarks: input.remarks,
    };
    setBatches((list) => [batch, ...list]);
    setAddOpen(false);
    successNotification("Batch started", `${batch.batchNo} · ${batch.targetUnits} × ${batch.product}`);
  };

  const handleComplete = (b: ProductionBatch) => {
    setBatches((list) =>
      list.map((x) =>
        x.id === b.id
          ? {
              ...x,
              status: "completed",
              endTime: new Date().toTimeString().slice(0, 5),
              producedUnits: x.producedUnits || x.targetUnits,
              outputLitres: x.outputLitres || x.inputLitres,
            }
          : x,
      ),
    );
    successNotification("Batch completed", `${b.batchNo} is ready for its quality check`);
  };

  const handleQuality = (b: ProductionBatch, result: "pass" | "fail") => {
    setBatches((list) => list.map((x) => (x.id === b.id ? { ...x, quality: result } : x)));
    successNotification(
      result === "pass" ? "Quality passed" : "Quality failed",
      `${b.batchNo} marked as ${result === "pass" ? "passed" : "failed"}`,
    );
  };

  const handleDelete = (b: ProductionBatch) => {
    Modal.confirm({
      title: `Delete ${b.batchNo}?`,
      content: "This removes the batch and its numbers from the reports. You can't undo it.",
      okText: "Delete batch",
      okButtonProps: { danger: true },
      cancelText: "Keep it",
      centered: true,
      onOk: () => setBatches((list) => list.filter((x) => x.id !== b.id)),
    });
  };

  const tableHandlers = {
    onComplete: handleComplete,
    onQuality: handleQuality,
    onDelete: handleDelete,
  };

  const tabs = [
    { key: "overview", label: "Overview", icon: <TbChartPie size={15} /> },
    { key: "batches", label: `Batches (${batches.length})`, icon: <TbBuildingFactory2 size={15} /> },
    { key: "quality", label: `Quality (${qualityChecks.length})`, icon: <TbFlask size={15} /> },
  ];

  const attention = [
    qcPending.length > 0 && {
      key: "qc",
      text: `${qcPending.length} finished batch${qcPending.length === 1 ? " is" : "es are"} waiting for a quality check`,
      action: "Review",
      onClick: () => {
        setTab("batches");
        setFilters({ ...EMPTY_FILTERS, status: "completed" });
      },
    },
    halted.length > 0 && {
      key: "halted",
      text: `${halted.length} batch${halted.length === 1 ? " is" : "es are"} halted`,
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
        subtitle={`${running.length} batch${running.length === 1 ? "" : "es"} running now · plan, run and quality-check every batch`}
        actions={
          <>
            <Button icon={<HiOutlineDownload size={15} />} className="!rounded-xl !h-9">
              Export
            </Button>
            <Button
              type="primary"
              icon={<HiOutlinePlus size={15} />}
              onClick={openAdd}
              className="!rounded-xl !h-9 !font-semibold"
            >
              New Batch
            </Button>
          </>
        }
      />

      <ProductionStatCards
        stats={stats}
        running={running.length}
        qcPending={qcPending.length}
        monthlyCost={monthlyCost}
      />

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
          <div className="lg:col-span-2">
            <ProductionTrendPanel data={trends} />
          </div>
          <CostBreakdownPanel breakdown={costBreakdown} />
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-[15px] font-bold text-slate-800">Recent batches</h3>
                <p className="text-xs text-slate-500 mt-0.5">The last five runs</p>
              </div>
              <Button type="link" onClick={() => setTab("batches")} className="!font-semibold !px-0">
                View all batches →
              </Button>
            </div>
            <ProductionBatchTable data={batches.slice(0, 5)} compact {...tableHandlers} />
          </div>
        </div>
      )}

      {tab === "batches" && (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center gap-3">
            <SearchInput
              value={filters.search}
              onChange={(search) => setFilters((f) => ({ ...f, search }))}
              placeholder="Search batch, product or operator…"
            />
            <div className="w-[160px]">
              <CustomSelect
                name="status"
                control={control}
                errors={errors}
                placeholder="All statuses"
                options={STATUS_OPTIONS}
                onChange={(v) => setFilters((f) => ({ ...f, status: (v || "") as BatchFilters["status"] }))}
              />
            </div>
            <div className="w-[200px]">
              <CustomSelect
                name="shift"
                control={control}
                errors={errors}
                placeholder="All shifts"
                options={SHIFT_OPTIONS}
                onChange={(v) => setFilters((f) => ({ ...f, shift: (v || "") as BatchFilters["shift"] }))}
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
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <ProductionBatchTable data={filtered} onClearFilters={clearFilters} {...tableHandlers} />
          </div>
        </>
      )}

      {tab === "quality" && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-[15px] font-bold text-slate-800">Quality checks</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Readings per batch. Red values are outside the safe range.
              </p>
            </div>
            <QualityCheckPanel data={qualityChecks} />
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

      <AddProductionBatchModal
        key={addSession}
        open={addOpen}
        onClose={() => setAddOpen(false)}
        nextBatchNo={nextBatchNumber(batches)}
        usedBatchNos={batches.map((b) => b.batchNo)}
        onSubmit={handleCreate}
      />
    </div>
  );
};

export default ProductionPage;
