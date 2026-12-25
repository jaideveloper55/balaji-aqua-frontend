import React, { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Alert, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useQuery } from "@tanstack/react-query";
import {
  HiOutlineDocumentText,
  HiOutlineDownload,
  HiOutlineSearch,
  HiOutlineCurrencyRupee,
  HiOutlineArrowSmUp,
  HiOutlineArrowSmDown,
  HiOutlineClipboardList,
  HiOutlineX,
  HiOutlineFilter,
} from "react-icons/hi";

import CustomSelect from "../../../components/common/CustomSelect";
import CustomDateRange from "../../../components/common/CustomDateRange";
import { getFullLedgerApi } from "../api/ledger.api";
import { errorNotification } from "../../../components/common/Notification";

import type {
  FilterFormValues,
  LedgerEntry,
  LedgerTableProps,
  LedgerResponse,
  EntryType,
} from "../types/Customer";
import {
  TYPE_FILTER_OPTIONS,
  PAGE_SIZE,
  ENTRY_MAP,
} from "../constants/ledgerConstants";
import { fmt, fmtDate } from "../../../utils/helpers";
import { describeBalance } from "../utils/balance";

import InvoiceDrawer from "./InvoiceDrawer";
import ExportModal from "./ExportModal";

import GSTToggle from "./ledger/GSTToggle";
import CustomStatCard from "../../../components/common/CustomStatCard";

const LedgerTable: React.FC<LedgerTableProps> = ({ customerId }) => {
  const [search, setSearch] = useState("");
  const [selectedEntry, setSelectedEntry] = useState<LedgerEntry | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showGST, setShowGST] = useState(true);

  // ── Form (filters) ─────────────────────────────────────────
  const {
    control,
    formState: { errors },
    watch,
  } = useForm<FilterFormValues>({
    defaultValues: { typeFilter: "all", dateRange: null },
  });
  const typeFilter = watch("typeFilter");
  const dateRange = watch("dateRange");

  // ── Server-side filters (sent to API) ──────────────────────
  const apiFilters = useMemo(() => {
    const f: {
      entryType?: EntryType;
      startDate?: string;
      endDate?: string;
    } = {};

    if (typeFilter && typeFilter !== "all") {
      f.entryType = typeFilter as EntryType;
    }
    if (dateRange?.[0]) {
      f.startDate = dateRange[0].format("YYYY-MM-DD");
    }
    if (dateRange?.[1]) {
      f.endDate = dateRange[1].format("YYYY-MM-DD");
    }
    return f;
  }, [typeFilter, dateRange]);

  // ── Fetch Ledger
  const { data, isLoading, isFetching, isError, error } =
    useQuery<LedgerResponse>({
      queryKey: ["getLedger", { customerId, ...apiFilters }],
      queryFn: () =>
        getFullLedgerApi(customerId!, apiFilters),
      enabled: !!customerId,
      refetchOnWindowFocus: false,
    });

  useEffect(() => {
    if (isError && error) {
      errorNotification(
        "Error",
        (error as any).message ?? "Failed to load ledger"
      );
    }
  }, [isError, error]);

  const entries = data?.data ?? [];

  // ── Client-side search filter (description + reference) ────
  const filtered = useMemo(() => {
    if (!search.trim()) return entries;
    const q = search.toLowerCase();
    return entries.filter(
      (e) =>
        (e.description || "").toLowerCase().includes(q) ||
        (e.referenceNo || "").toLowerCase().includes(q)
    );
  }, [entries, search]);

  const totalDebit = filtered.reduce((s, e) => s + e.debitAmount, 0);
  const totalCredit = filtered.reduce((s, e) => s + e.creditAmount, 0);
  const totalCGST = filtered.reduce((s, e) => s + e.cgst, 0);
  const totalSGST = filtered.reduce((s, e) => s + e.sgst, 0);

  const totalBaseDebit = filtered.reduce(
    (s, e) =>
      s + (e.debitAmount > 0 ? e.debitAmount - (e.cgst + e.sgst + e.igst) : 0),
    0
  );
  const totalBaseCredit = filtered.reduce(
    (s, e) =>
      s +
      (e.creditAmount > 0 ? e.creditAmount - (e.cgst + e.sgst + e.igst) : 0),
    0
  );

  const isFiltered = filtered.length !== (data?.summary.totalEntries ?? 0);

  // The saved balance, not a sum of the rows shown: filters must not change it.
  const outstanding = data?.summary.outstanding ?? 0;
  const balance = describeBalance(outstanding);
  const openInvoiceDue = data?.summary.openInvoiceDue ?? 0;
  const billsMissPayment = openInvoiceDue > Math.max(0, outstanding) + 0.01;
  const openingBalance = data?.summary.openingBalance ?? 0;

  // ── Column Definitions ─────────────────────────────────────
  const columns: ColumnsType<LedgerEntry> = useMemo(() => {
    const cols: ColumnsType<LedgerEntry> = [
      {
        title: "Date",
        dataIndex: "entryDate",
        key: "entryDate",
        width: 100,
        align: "center",
        defaultSortOrder: "descend" as const,
        sorter: (a, b) =>
          new Date(a.entryDate).getTime() - new Date(b.entryDate).getTime(),
        render: (d: string) => (
          <span className="text-xs font-medium text-slate-600 font-mono tabular-nums whitespace-nowrap">
            {fmtDate(d)}
          </span>
        ),
      },
      {
        title: "Type",
        dataIndex: "entryType",
        key: "entryType",
        width: 150,
        align: "center",
        render: (type: EntryType) => {
          const es = ENTRY_MAP[type];
          if (!es)
            return <span className="text-xs text-slate-400">{type}</span>;
          return (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap ${es.bg} ${es.text}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${es.dot}`} />
              {es.label}
            </span>
          );
        },
      },
      {
        title: "Description",
        dataIndex: "description",
        key: "description",
        align: "center",
        render: (text: string | null, record: LedgerEntry) => (
          <div className="flex items-center gap-2 ">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-700 font-medium truncate">
                {text || "—"}
              </p>
              {record.referenceNo && (
                <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                  {record.referenceNo}
                </p>
              )}
            </div>
          </div>
        ),
      },
      {
        title: showGST ? "Billed" : "Billed (Base)",
        dataIndex: "debitAmount",
        key: "debitAmount",
        width: 110,
        align: "center",
        sorter: (a, b) => a.debitAmount - b.debitAmount,
        render: (_: number, r: LedgerEntry) => {
          const baseAmount = r.debitAmount - (r.cgst + r.sgst + r.igst);
          return r.debitAmount > 0 ? (
            <span className="text-xs font-semibold text-red-500 font-mono tabular-nums whitespace-nowrap">
              ₹{fmt(showGST ? r.debitAmount : baseAmount)}
            </span>
          ) : (
            <span className="text-xs text-slate-300">—</span>
          );
        },
      },
      {
        title: showGST ? "Paid" : "Paid (Base)",
        dataIndex: "creditAmount",
        key: "creditAmount",
        width: 110,
        align: "center",
        sorter: (a, b) => a.creditAmount - b.creditAmount,
        render: (_: number, r: LedgerEntry) => {
          const baseAmount = r.creditAmount - (r.cgst + r.sgst + r.igst);
          return r.creditAmount > 0 ? (
            <span className="text-xs font-semibold text-emerald-600 font-mono tabular-nums whitespace-nowrap">
              ₹{fmt(showGST ? r.creditAmount : baseAmount)}
            </span>
          ) : (
            <span className="text-xs text-slate-300">—</span>
          );
        },
      },
    ];

    if (showGST) {
      cols.push(
        {
          title: "CGST",
          dataIndex: "cgst",
          key: "cgst",
          width: 85,
          align: "center",
          render: (v: number) =>
            v > 0 ? (
              <span className="text-[11px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
                ₹{fmt(v)}
              </span>
            ) : (
              <span className="text-xs text-slate-300">—</span>
            ),
        },
        {
          title: "SGST",
          dataIndex: "sgst",
          key: "sgst",
          width: 85,
          align: "center",
          render: (v: number) =>
            v > 0 ? (
              <span className="text-[11px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
                ₹{fmt(v)}
              </span>
            ) : (
              <span className="text-xs text-slate-300">—</span>
            ),
        }
      );
    }

    cols.push({
      title: "Balance",
      dataIndex: "balance",
      key: "balance",
      width: 120,
      align: "center",
      sorter: (a, b) => a.balance - b.balance,
      render: (v: number) => {
        const b = describeBalance(v);
        return (
          <div className="flex flex-col items-center gap-0.5" title={b.hint}>
            <span
              className={`text-xs font-bold font-mono tabular-nums whitespace-nowrap ${b.text}`}
            >
              {b.amount}
            </span>
            <span
              className={`px-1.5 rounded text-[10px] font-semibold ${b.badge}`}
            >
              {b.label}
            </span>
          </div>
        );
      },
    });

    return cols;
  }, [showGST]);

  return (
    <div className="flex flex-col gap-5 mx-auto">
      {billsMissPayment && (
        <Alert
          type="warning"
          showIcon
          title="Bills and customer balance do not match"
          description={
            <>
              Bills show <b>₹{fmt(openInvoiceDue)}</b> unpaid, but the customer
              balance is{" "}
              <b>
                {balance.amount} {balance.label}
              </b>
              . Some payments may not be marked on their bills. Check before
              collecting or refunding money.
            </>
          }
        />
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <CustomStatCard
          icon={<HiOutlineArrowSmUp size={22} />}
          color="#ef4444"
          bg="#fef2f2"
          value={`₹${fmt(showGST ? totalDebit : totalBaseDebit)}`}
          label={`Total Billed · ${showGST ? "incl. GST" : "excl. GST"}`}
          hint={isFiltered ? "For the entries shown" : undefined}
        />
        <CustomStatCard
          icon={<HiOutlineArrowSmDown size={22} />}
          color="#10b981"
          bg="#ecfdf5"
          value={`₹${fmt(showGST ? totalCredit : totalBaseCredit)}`}
          label="Total Paid"
          hint={isFiltered ? "For the entries shown" : undefined}
        />
        <CustomStatCard
          icon={<HiOutlineCurrencyRupee size={22} />}
          color={outstanding > 0 ? "#ef4444" : "#10b981"}
          bg={outstanding > 0 ? "#fef2f2" : "#ecfdf5"}
          value={balance.amount}
          label={`Balance now · ${balance.label}`}
          hint={
            openingBalance > 0.009
              ? `${balance.hint} · includes ₹${fmt(openingBalance)} opening balance`
              : balance.hint
          }
          alert={outstanding > 0}
        />
        <CustomStatCard
          icon={<HiOutlineClipboardList size={22} />}
          color="var(--brand-primary)"
          bg="var(--brand-soft)"
          value={filtered.length}
          label={isFiltered ? "Entries shown" : "Total Entries"}
        />
      </div>

      {/* Toolbar Row 1: Title + Actions */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[var(--brand-soft)] text-[color:var(--brand-primary)] flex items-center justify-center">
              <HiOutlineDocumentText className="text-sm" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Account Ledger</h3>
            <span className="text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
              {filtered.length} entries
            </span>
          </div>
          <div className="flex items-center gap-2">
            <GSTToggle
              showGST={showGST}
              onToggle={() => setShowGST(!showGST)}
            />
            <button
              onClick={() => setShowExportModal(true)}
              className="flex items-center gap-1.5 px-4 py-[7px] rounded-lg bg-[var(--brand-primary)] text-[color:var(--brand-on-primary)] text-xs font-semibold hover:bg-[var(--brand-hover)] active:bg-[var(--brand-primary)] transition-colors whitespace-nowrap"
            >
              <HiOutlineDownload className="text-sm" /> Export
            </button>
          </div>
        </div>

        {/* Toolbar Row 2: Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-shrink-0">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
            <input
              type="text"
              placeholder="Search description or ref..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 py-[7px] w-60 rounded-lg border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-[color:var(--brand-100)] focus:border-[color:var(--brand-400)] outline-none transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <HiOutlineX className="text-xs" />
              </button>
            )}
          </div>
          <div className="w-40 flex-shrink-0">
            <CustomSelect
              name="typeFilter"
              control={control}
              errors={errors}
              placeholder="All Types"
              options={TYPE_FILTER_OPTIONS}
              size="middle"
              showSearch={false}
              suffixIcon={<HiOutlineFilter className="text-slate-400" />}
            />
          </div>
          <div className="w-60 flex-shrink-0">
            <CustomDateRange
              name="dateRange"
              control={control}
              errors={errors}
              placeholder={["From", "To"]}
              size="middle"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
        <Table<LedgerEntry>
          columns={columns}
          dataSource={filtered}
          rowKey="id"
          size="middle"
          tableLayout="fixed"
          loading={isLoading || isFetching}
          pagination={{
            pageSize: PAGE_SIZE,
            showSizeChanger: false,
            showTotal: (total, range) => (
              <span className="text-xs text-slate-400">
                {range[0]}–{range[1]} of {total} entries
              </span>
            ),
          }}
          onRow={(record) => ({
            onClick: () => setSelectedEntry(record),
            className: "cursor-pointer",
          })}
          className="ledger-main-table"
          summary={() => (
            <Table.Summary>
              <Table.Summary.Row className="bg-slate-50">
                <Table.Summary.Cell index={0} colSpan={3} align="center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Total ({filtered.length} entries)
                  </span>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="center">
                  <span className="text-xs font-bold text-red-500 font-mono tabular-nums">
                    ₹{fmt(showGST ? totalDebit : totalBaseDebit)}
                  </span>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="center">
                  <span className="text-xs font-bold text-emerald-600 font-mono tabular-nums">
                    ₹{fmt(showGST ? totalCredit : totalBaseCredit)}
                  </span>
                </Table.Summary.Cell>
                {showGST && (
                  <>
                    <Table.Summary.Cell index={3} align="center">
                      <span className="text-[10px] font-bold text-slate-500 font-mono tabular-nums">
                        ₹{fmt(totalCGST)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="center">
                      <span className="text-[10px] font-bold text-slate-500 font-mono tabular-nums">
                        ₹{fmt(totalSGST)}
                      </span>
                    </Table.Summary.Cell>
                  </>
                )}
                <Table.Summary.Cell index={showGST ? 5 : 3} align="center">
                  {isFiltered ? (
                    <span className="text-xs text-slate-300">—</span>
                  ) : (
                    <span
                      className={`text-xs font-black font-mono tabular-nums whitespace-nowrap ${balance.text}`}
                    >
                      {balance.amount} {balance.label}
                    </span>
                  )}
                </Table.Summary.Cell>
              </Table.Summary.Row>
            </Table.Summary>
          )}
        />
      </div>

      {/* Modals */}
      {selectedEntry && (
        <InvoiceDrawer
          entry={selectedEntry}
          onClose={() => setSelectedEntry(null)}
          showGST={showGST}
        />
      )}
      {showExportModal && (
        <ExportModal
          data={filtered}
          onClose={() => setShowExportModal(false)}
          showGST={showGST}
        />
      )}
    </div>
  );
};

export default LedgerTable;
