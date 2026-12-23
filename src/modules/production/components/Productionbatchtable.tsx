import React from "react";
import { Table, Tooltip, Dropdown } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { MenuProps, TableProps } from "antd";
import {
  HiOutlineDotsVertical,
  HiOutlineBeaker,
  HiOutlineFlag,
  HiOutlinePause,
  HiOutlinePencil,
  HiOutlinePlay,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineSearch,
} from "react-icons/hi";
import { TbBuildingFactory2 } from "react-icons/tb";
import CustomEmpty from "../../../components/common/CustomEmpty";
import {
  BatchFilters,
  BatchSortKey,
  ProductionBatch,
  ProductionStatus,
  ProductionShift,
  QualityResult,
} from "../types/Production";
import {
  STATUS_COLORS,
  QUALITY_COLORS,
  SHIFT_BADGE,
} from "../constants/Production.constants";

interface Props {
  data: ProductionBatch[];
  loading?: boolean;
  /** Shorter table for the Overview tab. */
  compact?: boolean;
  /** Paging and sorting are done by the server. Leave out to show the rows as they are. */
  paging?: Pick<BatchFilters, "page" | "limit" | "sortBy" | "sortOrder"> & { total: number };
  onPagingChange?: (
    next: Pick<BatchFilters, "page" | "limit" | "sortBy" | "sortOrder">,
  ) => void;
  onComplete?: (batch: ProductionBatch) => void;
  onHalt?: (batch: ProductionBatch) => void;
  onResume?: (batch: ProductionBatch) => void;
  onQualityCheck?: (batch: ProductionBatch) => void;
  onEdit?: (batch: ProductionBatch) => void;
  /** Leave out to hide Delete (only admins may delete). */
  onDelete?: (batch: ProductionBatch) => void;
  /** Given only while filters are on, to explain an empty list. */
  onClearFilters?: () => void;
  onAdd?: () => void;
}

const Pill: React.FC<{ bg: string; color: string; dot?: string; pulse?: boolean; children: React.ReactNode }> = ({
  bg,
  color,
  dot,
  pulse,
  children,
}) => (
  <span
    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
    style={{ background: bg, color }}
  >
    {dot && (
      <span
        className={`w-1.5 h-1.5 rounded-full ${pulse ? "animate-pulse" : ""}`}
        style={{ background: dot }}
      />
    )}
    {children}
  </span>
);

const StatusPill: React.FC<{ status: ProductionStatus; reason?: string | null }> = ({
  status,
  reason,
}) => {
  const s = STATUS_COLORS[status];
  return (
    <Tooltip title={status === "halted" ? reason : undefined}>
      <span>
        <Pill bg={s.bg} color={s.color} dot={s.dot} pulse={status === "in_progress"}>
          {s.label}
        </Pill>
      </span>
    </Tooltip>
  );
};

const QualityPill: React.FC<{ q: QualityResult }> = ({ q }) => {
  const s = QUALITY_COLORS[q];
  return (
    <Pill bg={s.bg} color={s.color}>
      {s.label}
    </Pill>
  );
};

const ShiftPill: React.FC<{ shift: ProductionShift }> = ({ shift }) => {
  const s = SHIFT_BADGE[shift];
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
      style={{ background: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  );
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const ProductionBatchTable: React.FC<Props> = ({
  data,
  loading,
  compact = false,
  paging,
  onPagingChange,
  onComplete,
  onHalt,
  onResume,
  onQualityCheck,
  onEdit,
  onDelete,
  onClearFilters,
  onAdd,
}) => {
  // Without server paging there is nothing to sort by, so the arrows are hidden
  const sorting = (key: BatchSortKey) =>
    paging
      ? {
          sorter: true,
          sortOrder:
            paging.sortBy === key
              ? paging.sortOrder === "asc"
                ? ("ascend" as const)
                : ("descend" as const)
              : null,
        }
      : {};

  const handleChange: TableProps<ProductionBatch>["onChange"] = (page, _, sorter, { action }) => {
    if (!paging) return;
    const active = Array.isArray(sorter) ? sorter[0] : sorter;
    const order = active?.order;
    onPagingChange?.({
      page: action === "sort" ? 1 : (page.current ?? 1),
      limit: page.pageSize ?? paging.limit,
      sortBy: order ? (active.field as BatchSortKey) : undefined,
      sortOrder: order ? (order === "ascend" ? "asc" : "desc") : undefined,
    });
  };

  const menuFor = (row: ProductionBatch): MenuProps["items"] => {
    const items: MenuProps["items"] = [];
    if (row.status === "in_progress")
      items.push(
        {
          key: "complete",
          label: "Mark as completed",
          icon: <HiOutlineFlag />,
          onClick: () => onComplete?.(row),
        },
        {
          key: "halt",
          label: "Halt batch",
          icon: <HiOutlinePause />,
          onClick: () => onHalt?.(row),
        },
      );
    if (row.status === "halted")
      items.push({
        key: "resume",
        label: "Resume batch",
        icon: <HiOutlinePlay />,
        onClick: () => onResume?.(row),
      });
    if (row.quality === "pending" && row.status === "completed")
      items.push({
        key: "quality",
        label: "Add quality check",
        icon: <HiOutlineBeaker />,
        onClick: () => onQualityCheck?.(row),
      });
    items.push({
      key: "edit",
      label: "Edit batch",
      icon: <HiOutlinePencil />,
      onClick: () => onEdit?.(row),
    });
    if (onDelete)
      items.push(
        { type: "divider" },
        {
          key: "delete",
          label: "Delete batch",
          icon: <HiOutlineTrash />,
          danger: true,
          onClick: () => onDelete(row),
        },
      );
    return items;
  };

  const columns: ColumnsType<ProductionBatch> = [
    {
      title: "Batch",
      key: "batchNo",
      width: 220,
      align: "center",
      render: (_, row) => (
        <div className="inline-flex items-center gap-3 text-left">
          <div className="w-9 h-9 rounded-xl bg-[var(--brand-soft)] text-[color:var(--brand-primary)] flex items-center justify-center shrink-0">
            <TbBuildingFactory2 size={18} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-[13px] whitespace-nowrap">
              {row.batchNo}
            </p>
            <p className="text-xs text-slate-500">{row.product}</p>
          </div>
        </div>
      ),
    },
    {
      title: "Date / Shift",
      dataIndex: "date",
      key: "date",
      width: 140,
      align: "center",
      ...sorting("date"),
      render: (_, row) => (
        <div className="flex flex-col items-center gap-1">
          <span className="text-[13px] font-medium text-slate-700 whitespace-nowrap">
            {new Date(row.date).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
          <ShiftPill shift={row.shift} />
        </div>
      ),
    },
    {
      title: "Produced / Target",
      key: "production",
      width: 180,
      align: "center",
      render: (_, row) => {
        const pct = row.targetUnits > 0 ? Math.round((row.producedUnits / row.targetUnits) * 100) : 0;
        const color = pct >= 100 ? "#10B981" : pct >= 80 ? "#0EA5E9" : "#F59E0B";
        return (
          <Tooltip title={`${pct}% of target`}>
            <div className="w-36 mx-auto">
              <p className="text-[13px] tabular-nums mb-1">
                <span className="font-bold text-slate-800">
                  {row.producedUnits.toLocaleString("en-IN")}
                </span>
                <span className="text-slate-400">
                  {" "}/ {row.targetUnits.toLocaleString("en-IN")}
                </span>
              </p>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(pct, 100)}%`, background: color }}
                />
              </div>
            </div>
          </Tooltip>
        );
      },
    },
    {
      title: "Output",
      key: "yield",
      width: 120,
      align: "center",
      render: (_, row) => {
        if (!row.outputLitres || !row.inputLitres)
          return (
            <span className="text-[12px] text-slate-400">
              {row.status === "in_progress" ? "Filling…" : "Not recorded"}
            </span>
          );
        const yieldPct = Math.round((row.outputLitres / row.inputLitres) * 100);
        return (
          <div>
            <p className="text-[13px] font-semibold text-slate-800 tabular-nums">
              {row.outputLitres.toLocaleString("en-IN")} L
            </p>
            <p
              className={`text-[11px] font-medium ${
                yieldPct >= 95 ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {yieldPct}% yield
            </p>
          </div>
        );
      },
    },
    {
      title: "Cost / Unit",
      dataIndex: "costPerUnit",
      key: "costPerUnit",
      width: 120,
      align: "center",
      ...sorting("costPerUnit"),
      render: (_, row) => (
        <div>
          <p className="text-[13px] font-bold text-slate-800 tabular-nums">
            ₹{row.costPerUnit.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            ₹{row.totalCost.toLocaleString("en-IN")} total
          </p>
        </div>
      ),
    },
    {
      title: "Quality",
      dataIndex: "quality",
      key: "quality",
      width: 110,
      align: "center",
      render: (q: QualityResult) => <QualityPill q={q} />,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 130,
      align: "center",
      render: (s: ProductionStatus, row) => <StatusPill status={s} reason={row.haltReason} />,
    },
    {
      title: "Operator",
      dataIndex: "operator",
      key: "operator",
      width: 160,
      align: "center",
      render: (name: string) => (
        <div className="inline-flex items-center gap-2 text-left">
          <span className="w-7 h-7 rounded-full bg-[var(--brand-soft)] text-[color:var(--brand-primary)] text-[10px] font-bold flex items-center justify-center shrink-0">
            {initials(name)}
          </span>
          <span className="text-[13px] text-slate-700 whitespace-nowrap">{name}</span>
        </div>
      ),
    },
    {
      title: "",
      key: "actions",
      width: 60,
      align: "center",
      fixed: "right",
      render: (_, row) => (
        <Dropdown trigger={["click"]} placement="bottomRight" menu={{ items: menuFor(row) }}>
          <button
            type="button"
            aria-label={`Actions for ${row.batchNo}`}
            className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <HiOutlineDotsVertical className="text-slate-500" size={18} />
          </button>
        </Dropdown>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={data}
      rowKey="id"
      loading={loading}
      tableLayout="fixed"
      scroll={{ x: 1180 }}
      onChange={handleChange}
      pagination={
        compact || !paging
          ? false
          : {
              current: paging.page,
              pageSize: paging.limit,
              total: paging.total,
              showSizeChanger: true,
              pageSizeOptions: [10, 20, 50],
              showTotal: (total, range) => (
                <span className="text-[11px] text-slate-400">
                  Showing {range[0]}–{range[1]} of {total} batches
                </span>
              ),
            }
      }
      locale={{
        emptyText: onClearFilters ? (
          <CustomEmpty
            icon={<HiOutlineSearch size={24} />}
            title="No batches match"
            description="Try another batch number, product or operator, or clear the filters."
            actionLabel="Clear filters"
            onAction={onClearFilters}
            size="sm"
          />
        ) : (
          <CustomEmpty
            icon={<TbBuildingFactory2 size={24} />}
            title="No batches yet"
            description="Start your first batch to see its output, cost and quality here."
            actionLabel="New Batch"
            actionIcon={<HiOutlinePlus size={16} />}
            onAction={onAdd}
            size="sm"
          />
        ),
      }}
    />
  );
};

export default ProductionBatchTable;
