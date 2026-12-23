import React from "react";
import { Dropdown, Table, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  HiOutlineBeaker,
  HiOutlineDotsVertical,
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlineTrash,
} from "react-icons/hi";
import CustomEmpty from "../../../../components/common/CustomEmpty";
import { QUALITY_COLORS, QUALITY_RANGES } from "../../constants/Production.constants";
import { QualityCheck, QualityResult } from "../../types/Production";

interface Props {
  data: QualityCheck[];
  loading?: boolean;
  paging: { page: number; limit: number; total: number };
  onPageChange: (page: number) => void;
  onAdd?: () => void;
  onEdit: (check: QualityCheck) => void;
  /** Leave out to hide Delete (only admins may delete). */
  onDelete?: (check: QualityCheck) => void;
}

const StatusBadge: React.FC<{ q: QualityResult }> = ({ q }) => {
  const s = QUALITY_COLORS[q];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: s.bg, color: s.color }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: s.color }}
      />
      {s.label}
    </span>
  );
};

const RangeCell: React.FC<{
  value: number;
  range: { min: number; max: number; unit: string };
  label: string;
}> = ({ value, range, label }) => {
  const inRange = value >= range.min && value <= range.max;
  const span = range.max - range.min;
  const pos = Math.max(0, Math.min(100, ((value - range.min) / span) * 100));

  return (
    <Tooltip
      title={`${label}: ${value}${range.unit} (Range: ${range.min}-${range.max}${range.unit})`}
    >
      <div className="w-[68px] mx-auto">
        <div className="flex items-baseline justify-center mb-1">
          <span
            className={`text-sm font-bold tabular-nums ${
              inRange ? "text-slate-800" : "text-red-600"
            }`}
          >
            {value}
            <span className="text-[10px] text-slate-400 ml-0.5">
              {range.unit}
            </span>
          </span>
        </div>
        <div className="h-1 bg-slate-100 rounded-full relative overflow-hidden">
          <div
            className="absolute top-0 h-full rounded-full"
            style={{
              left: 0,
              width: `${pos}%`,
              background: inRange ? "#10B981" : "#EF4444",
            }}
          />
        </div>
      </div>
    </Tooltip>
  );
};

const QualityCheckPanel: React.FC<Props> = ({
  data,
  loading,
  paging,
  onPageChange,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const columns: ColumnsType<QualityCheck> = [
    {
      title: "Batch / Date",
      key: "batch",
      width: 200,
      align: "center",
      render: (_, row) => (
        <div className="inline-flex items-center gap-3 text-left">
          <div className="w-9 h-9 rounded-xl bg-[var(--brand-soft)] text-[color:var(--brand-primary)] flex items-center justify-center shrink-0">
            <HiOutlineBeaker size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">
              {row.batchNo}
            </p>
            <p className="text-[11px] text-slate-500">
              {new Date(row.date).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
              })}
            </p>
          </div>
        </div>
      ),
    },
    {
      title: "TDS",
      dataIndex: "tds",
      key: "tds",
      width: 100,
      align: "center",
      render: (v: number) => (
        <RangeCell value={v} range={QUALITY_RANGES.tds} label="TDS" />
      ),
    },
    {
      title: "pH",
      dataIndex: "ph",
      key: "ph",
      width: 100,
      align: "center",
      render: (v: number) => (
        <RangeCell value={v} range={QUALITY_RANGES.ph} label="pH" />
      ),
    },
    {
      title: "Temp",
      dataIndex: "temperature",
      key: "temperature",
      width: 100,
      align: "center",
      render: (v: number) => (
        <RangeCell
          value={v}
          range={QUALITY_RANGES.temperature}
          label="Temperature"
        />
      ),
    },
    {
      title: "Hardness",
      dataIndex: "hardness",
      key: "hardness",
      width: 100,
      align: "center",
      render: (v: number) => (
        <RangeCell value={v} range={QUALITY_RANGES.hardness} label="Hardness" />
      ),
    },
    {
      title: "Chlorine",
      dataIndex: "chlorine",
      key: "chlorine",
      width: 100,
      align: "center",
      render: (v: number) => (
        <RangeCell value={v} range={QUALITY_RANGES.chlorine} label="Free chlorine" />
      ),
    },
    {
      title: "Result",
      dataIndex: "result",
      key: "result",
      width: 90,
      align: "center",
      render: (q: QualityResult) => <StatusBadge q={q} />,
    },
    {
      title: "Inspector",
      dataIndex: "inspector",
      key: "inspector",
      width: 130,
      align: "center",
      render: (name: string, row) => (
        <>
          <p className="text-sm text-slate-700 truncate">{name}</p>
          {row.remarks && (
            <Tooltip title={row.remarks}>
              <p className="text-[11px] text-slate-500 truncate">{row.remarks}</p>
            </Tooltip>
          )}
        </>
      ),
    },
    {
      title: "",
      key: "actions",
      width: 48,
      align: "center",
      fixed: "right",
      render: (_, row) => (
        <Dropdown
          trigger={["click"]}
          placement="bottomRight"
          menu={{
            items: [
              {
                key: "edit",
                label: "Edit check",
                icon: <HiOutlinePencil />,
                onClick: () => onEdit(row),
              },
              ...(onDelete
                ? [
                    { type: "divider" as const },
                    {
                      key: "delete",
                      label: "Delete check",
                      icon: <HiOutlineTrash />,
                      danger: true,
                      onClick: () => onDelete(row),
                    },
                  ]
                : []),
            ],
          }}
        >
          <button
            type="button"
            aria-label={`Actions for the ${row.batchNo} check`}
            className="-mx-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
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
      scroll={{ x: 968 }}
      pagination={{
        current: paging.page,
        pageSize: paging.limit,
        total: paging.total,
        showSizeChanger: false,
        hideOnSinglePage: true,
        onChange: onPageChange,
      }}
      locale={{
        emptyText: (
          <CustomEmpty
            icon={<HiOutlineBeaker size={24} />}
            title="No quality checks yet"
            description="Add the first test readings for a finished batch."
            actionLabel={onAdd ? "Add quality check" : undefined}
            actionIcon={<HiOutlinePlus size={16} />}
            onAction={onAdd}
            size="sm"
          />
        ),
      }}
    />
  );
};

export default QualityCheckPanel;
