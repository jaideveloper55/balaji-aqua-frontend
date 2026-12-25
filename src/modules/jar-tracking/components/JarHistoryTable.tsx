import React from "react";
import { Button, Table, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { HiOutlineClock, HiOutlineSearch, HiOutlineTrash } from "react-icons/hi";
import CustomEmpty from "../../../components/common/CustomEmpty";
import type { JarEntry } from "../types/JarTracking";
import { formatDate } from "../utils/jarFormat";
import { EntryPill, JarCounts } from "./JarPills";

interface Props {
  rows: JarEntry[];
  loading: boolean;
  filtered: boolean;
  paging: { page: number; limit: number; total: number };
  onPagingChange: (next: { page: number; limit: number }) => void;
  /** Left out for roles that can't delete. */
  onDelete?: (row: JarEntry) => void;
  onClearFilters: () => void;
}

const JarHistoryTable: React.FC<Props> = ({
  rows,
  loading,
  filtered,
  paging,
  onPagingChange,
  onDelete,
  onClearFilters,
}) => {
  const columns: ColumnsType<JarEntry> = [
    {
      title: "Date",
      key: "date",
      align: "center",
      responsive: ["md"],
      render: (_, row) => (
        <span className="text-[13px] font-medium text-slate-700 whitespace-nowrap">
          {formatDate(row.date)}
        </span>
      ),
    },
    {
      title: "Customer / place",
      key: "place",
      align: "center",
      render: (_, row) => (
        <div>
          <p className="text-[13px] font-semibold text-slate-900">{row.place}</p>
          <p className="md:hidden text-xs text-slate-500">{formatDate(row.date)}</p>
          {(row.billNo || row.notes) && (
            <p className="text-xs text-slate-500">
              {[row.billNo && `Bill ${row.billNo}`, row.notes].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      ),
    },
    {
      title: "Type",
      key: "type",
      align: "center",
      responsive: ["md"],
      render: (_, row) => <EntryPill type={row.type} />,
    },
    { title: "Jars", key: "jars", align: "center", render: (_, row) => <JarCounts entry={row} /> },
    {
      title: "Driver",
      key: "driver",
      align: "center",
      responsive: ["lg"],
      render: (_, row) => <span className="text-[13px] text-slate-600">{row.driver ?? "–"}</span>,
    },
  ];
  if (onDelete)
    columns.push({
      title: "",
      key: "actions",
      width: 60,
      align: "center",
      render: (_, row) => (
        <Tooltip title={row.billNo ? `Cancel bill ${row.billNo} to undo this` : "Delete entry"}>
          <Button
            type="text"
            danger
            disabled={!!row.billNo}
            icon={<HiOutlineTrash size={17} />}
            aria-label={`Delete entry for ${row.place} on ${formatDate(row.date)}`}
            onClick={() => onDelete(row)}
          />
        </Tooltip>
      ),
    });

  return (
    <Table
      columns={columns}
      dataSource={rows}
      rowKey="id"
      loading={loading}
      pagination={{
        current: paging.page,
        pageSize: paging.limit,
        total: paging.total,
        onChange: (page, limit) => onPagingChange({ page: limit === paging.limit ? page : 1, limit }),
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50],
        showTotal: (total, range) => (
          <span className="text-xs text-slate-500">
            Showing {range[0]}–{range[1]} of {total} entries
          </span>
        ),
      }}
      locale={{
        emptyText: filtered ? (
          <CustomEmpty
            icon={<HiOutlineSearch size={24} />}
            title="No entries match"
            description="Try another name, type or date, or clear the filters."
            actionLabel="Clear filters"
            onAction={onClearFilters}
            size="sm"
          />
        ) : (
          <CustomEmpty
            icon={<HiOutlineClock size={24} />}
            title={loading ? "Loading history…" : "No jar entries yet"}
            description={loading ? undefined : "Every delivery, pickup, damage and purchase will show here."}
            size="sm"
          />
        ),
      }}
    />
  );
};

export default JarHistoryTable;
