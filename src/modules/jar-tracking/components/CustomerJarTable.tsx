import React from "react";
import { Button, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { HiOutlineSearch, HiOutlineUsers } from "react-icons/hi";
import CustomEmpty from "../../../components/common/CustomEmpty";
import type { CustomerJarRow } from "../types/JarTracking";
import { STATUS_META } from "../constants/jarConstants";
import { daysAgoText, formatDate, jars } from "../utils/jarFormat";
import { StatusPill } from "./JarPills";

interface Props {
  rows: CustomerJarRow[];
  loading: boolean;
  /** Filters are hiding rows; otherwise there are no customers at all. */
  filtered: boolean;
  onOpen: (row: CustomerJarRow) => void;
  onRecord: (row: CustomerJarRow) => void;
  onClearFilters: () => void;
}

const HeldBar: React.FC<{ row: CustomerJarRow }> = ({ row }) => {
  if (!row.jarLimit) return <strong className="text-[13px] text-slate-900 tabular-nums">{row.held}</strong>;
  const pct = Math.min(100, (row.held / row.jarLimit) * 100);
  return (
    <div className="w-28 sm:w-36 mx-auto">
      <p className="text-[13px] tabular-nums mb-1">
        <strong className="text-slate-900">{row.held}</strong>
        <span className="text-slate-500"> of {row.jarLimit}</span>
      </p>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${row.held > row.jarLimit ? "bg-amber-500" : "bg-[var(--brand-primary)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

const LastMove: React.FC<{ move: CustomerJarRow["lastGiven"] }> = ({ move }) =>
  move ? (
    <div>
      <p className="text-[13px] font-medium text-slate-700">{daysAgoText(move.date)}</p>
      <p className="text-xs text-slate-500">
        {jars(move.count)} · {formatDate(move.date)}
      </p>
    </div>
  ) : (
    <span className="text-[13px] text-slate-500">Never</span>
  );

const CustomerJarTable: React.FC<Props> = ({ rows, loading, filtered, onOpen, onRecord, onClearFilters }) => {
  const columns: ColumnsType<CustomerJarRow> = [
    {
      title: "Customer",
      key: "name",
      align: "center",
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (_, row) => (
        <div className="min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(row);
            }}
            className="text-[13px] font-semibold text-slate-900 hover:text-[color:var(--brand-primary)] hover:underline"
          >
            {row.name}
          </button>
          <p className="text-xs text-slate-500">{row.area}</p>
          {/* Phones hide the columns on the right, so show the status here. */}
          <div className="md:hidden mt-1.5">
            <StatusPill status={row.status} />
          </div>
        </div>
      ),
    },
    {
      title: "Jars with customer",
      key: "held",
      align: "center",
      sorter: (a, b) => a.held - b.held,
      render: (_, row) => <HeldBar row={row} />,
    },
    {
      title: "Status",
      key: "status",
      align: "center",
      responsive: ["md"],
      sorter: (a, b) => STATUS_META[a.status].order - STATUS_META[b.status].order,
      render: (_, row) => <StatusPill status={row.status} />,
    },
    {
      title: "Last given",
      key: "lastGiven",
      align: "center",
      responsive: ["lg"],
      render: (_, row) => <LastMove move={row.lastGiven} />,
    },
    {
      title: "Last collected",
      key: "lastCollected",
      align: "center",
      responsive: ["lg"],
      render: (_, row) => <LastMove move={row.lastCollected} />,
    },
    {
      title: "",
      key: "actions",
      align: "center",
      responsive: ["sm"],
      render: (_, row) => (
        <Button
          onClick={(e) => {
            e.stopPropagation();
            onRecord(row);
          }}
          aria-label={`Record jars for ${row.name}`}
          className="!rounded-xl"
        >
          Record jars
        </Button>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={rows}
      rowKey="id"
      loading={loading}
      onRow={(row) => ({ onClick: () => onOpen(row), className: "cursor-pointer" })}
      pagination={{
        defaultPageSize: 10,
        hideOnSinglePage: true,
        showTotal: (total, range) => (
          <span className="text-xs text-slate-500">
            Showing {range[0]}–{range[1]} of {total} customers
          </span>
        ),
      }}
      locale={{
        emptyText: filtered ? (
          <CustomEmpty
            icon={<HiOutlineSearch size={24} />}
            title="No customers match"
            description="Try another name or area, or clear the filters."
            actionLabel="Clear filters"
            onAction={onClearFilters}
            size="sm"
          />
        ) : (
          <CustomEmpty
            icon={<HiOutlineUsers size={24} />}
            title={loading ? "Loading customers…" : "No customers yet"}
            description={loading ? undefined : "Add customers in Customer Management to track their jars."}
            size="sm"
          />
        ),
      }}
    />
  );
};

export default CustomerJarTable;
