import React, { useMemo } from "react";
import { Table, Tag, Dropdown, message, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useForm } from "react-hook-form";
import {
  HiOutlineSearch,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineBan,
  HiOutlineEye,
  HiOutlinePrinter,
  HiOutlinePencil,
  HiOutlineDotsVertical,
  HiOutlineTrash,
  HiOutlineChat,
} from "react-icons/hi";
import { HiClipboardDocumentList } from "react-icons/hi2";
import { formatCurrency, getCustomerTypeColor } from "../../utils/Helpers";
import StatCard from "../StatCard";
import DeliveryTag from "../DeliveryTag";
import SourceFilter, { BillSource } from "../SourceFilter";
import { Invoice } from "../../types/billing";
import CustomDateRange from "../../../../components/common/CustomDateRange";

export type DateRange = [any, any] | null;

interface InvoiceStats {
  total: number;
  paid: number;
  pending: number;
  partial: number;
  overdue: number;
  totalAmount: number;
  collected: number;
  pendingAmount: number;
}

interface Props {
  customerName?: string;
  onClearCustomer: () => void;
  invoices: Invoice[];
  stats: InvoiceStats;
  search: string;
  statusFilter: string;
  sourceFilter: BillSource;
  onSourceFilterChange: (value: BillSource) => void;
  onDelete?: (invoice: Invoice) => void;
  dateRange: DateRange;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onDateRangeChange: (range: DateRange) => void;
  onView: (invoice: Invoice) => void;
  onPrint: (invoice: Invoice) => void;
  onExport?: () => void;
  userRole?: string;
  onCorrect?: (invoice: Invoice) => void;
}

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "paid", label: "Paid" },
  { key: "pending", label: "Pending" },
  { key: "partial", label: "Partial" },
  { key: "overdue", label: "Overdue" },
];

// Builds the actual bill/receipt text sent over WhatsApp. Branches on
// whether there's a balance, since this button now fires for EVERY
// invoice — paid or not — not just ones with money still owed. Sending a
// fully-paid customer a message that says "reminder: ₹0 is pending"
// would look broken, so a paid invoice gets a thank-you/receipt framing
// instead of a reminder framing.
const buildInvoiceMessage = (invoice: Invoice): string => {
  const lines = [
    `Hi ${invoice.customerName}, here are your invoice details:`,
    "",
    `Invoice No: ${invoice.invoiceNo}`,
    `Date: ${invoice.date}`,
    `Total Amount: ${formatCurrency(invoice.grandTotal)}`,
  ];

  if (invoice.balanceAmount > 0) {
    lines.push(`Paid: ${formatCurrency(invoice.paidAmount)}`);
    lines.push(`Balance Due: ${formatCurrency(invoice.balanceAmount)}`);
    if (invoice.dueDate) lines.push(`Due Date: ${invoice.dueDate}`);
    lines.push("", "Kindly settle the balance at your convenience.");
  } else {
    lines.push("Status: Fully Paid \u2705");
    lines.push("", "Thank you for your payment!");
  }

  lines.push("", "\u2014 Balaji Aqua Water Plant");
  return lines.join("\n");
};

const sendInvoiceWhatsApp = async (invoice: Invoice) => {
  const raw = (invoice.customerPhone || "").replace(/\D/g, "");
  if (!raw) return;
  const phone = raw.length === 10 ? `91${raw}` : raw;

  const msg = buildInvoiceMessage(invoice);
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  const win = window.open(url, "_blank", "noopener,noreferrer");

  if (!win || win.closed || typeof win.closed === "undefined") {
    try {
      await navigator.clipboard.writeText(msg);
      message.warning(
        "Pop-up was blocked. The invoice message has been copied — paste it into WhatsApp manually."
      );
    } catch {
      message.warning(
        "Pop-up was blocked. Please allow pop-ups for this site to send WhatsApp messages."
      );
    }
  }
};

const InvoicesTab: React.FC<Props> = ({
  customerName,
  onClearCustomer,
  invoices,
  stats,
  search,
  statusFilter,
  sourceFilter,
  onSourceFilterChange,
  onDateRangeChange,
  onSearchChange,
  onStatusFilterChange,
  onView,
  onDelete,
  dateRange,
  onPrint,
  userRole,
  onCorrect,
}) => {
  const {
    control,
    formState: { errors },
  } = useForm({
    values: { dateRange },
  });

  // Staff shouldn't see the total amount collected at a glance — same
  // reasoning as hiding Total Collection on the Billing Daily Summary tab
  // and Total Stock on Inventory. This only hides the card here; the
  // table's own Paid column still shows each invoice's paid amount
  // individually, so this is a summary-level restriction, not a full one.
  const canSeeCollected = userRole !== "STAFF";

  const filteredInvoices = useMemo(() => {
    if (!search) return invoices;
    const q = search.toLowerCase();
    return invoices.filter(
      (inv) =>
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q)
    );
  }, [invoices, search]);

  const columns: ColumnsType<Invoice> = [
    {
      title: "Invoice",
      dataIndex: "invoiceNo",
      width: 200,
      render: (no: string, r) => (
        <div>
          <div className="text-[13px] font-semibold text-gray-900">{no}</div>
          <div className="text-[11px] text-gray-400">
            Bill date: {r.date}
          </div>
          <DeliveryTag orderNos={[r.deliveryOrderNo]} />
        </div>
      ),
    },

    {
      title: "Customer",
      dataIndex: "customerName",
      width: 180,
      align: "center",
      render: (name: string, r) => (
        <div className="flex flex-col items-center">
          <div className="text-[13px] font-medium text-gray-800">{name}</div>

          <Tag
            className="!text-[10px] !px-1.5 !py-0 !m-0 !mt-0.5 !border-0 !rounded-md"
            color={getCustomerTypeColor(r.customerType)}
          >
            {r.customerType}
          </Tag>

          {r.eventNumber && (
            <div className="mt-1 text-[11px] text-[color:var(--brand-primary)]">
              <Tag color="blue" className="!m-0 !text-[10px]">
                Event: {r.eventNumber}
              </Tag>
              {r.eventName && (
                <div className="mt-0.5 text-gray-500">{r.eventName}</div>
              )}
            </div>
          )}
        </div>
      ),
    },

    {
      title: "Amount",
      dataIndex: "grandTotal",
      width: 110,
      align: "center",
      sorter: (a, b) => a.grandTotal - b.grandTotal,
      render: (v: number) => (
        <span className="text-[13px] font-semibold text-gray-900 tabular-nums">
          {formatCurrency(v)}
        </span>
      ),
    },
    {
      title: "Paid",
      dataIndex: "paidAmount",
      width: 100,
      align: "center",
      render: (v: number) => (
        <span className="text-[13px] font-medium text-emerald-600 tabular-nums">
          {formatCurrency(v)}
        </span>
      ),
    },
    {
      title: "Balance",
      dataIndex: "balanceAmount",
      width: 100,
      align: "center",
      render: (v: number) =>
        v > 0 ? (
          <span className="text-[13px] font-medium text-red-500 tabular-nums">
            {formatCurrency(v)}
          </span>
        ) : (
          <span className="text-[12px] text-gray-300">&mdash;</span>
        ),
    },
    {
      title: "Due Date",
      dataIndex: "dueDate",
      width: 110,
      align: "center",
      render: (d: string | null) =>
        d ? (
          <span className="text-[12px] text-gray-600">{d}</span>
        ) : (
          <span className="text-[12px] text-gray-300">&mdash;</span>
        ),
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 100,
      align: "center" as const,

      filters: STATUS_TABS.filter((t) => t.key !== "all").map((t) => ({
        text: t.label,
        value: t.key,
      })),

      onFilter: (val, r) => r.status === val,

      render: (status: string) => {
        const statusStyles: Record<
          string,
          { bg: string; text: string; dot: string }
        > = {
          Paid: {
            bg: "bg-emerald-50",
            text: "text-emerald-700",
            dot: "bg-emerald-500",
          },
          Pending: {
            bg: "bg-amber-50",
            text: "text-amber-700",
            dot: "bg-amber-500",
          },
          Partial: {
            bg: "bg-[var(--brand-soft)]",
            text: "text-[color:var(--brand-hover)]",
            dot: "bg-[var(--brand-primary)]",
          },
          Overdue: {
            bg: "bg-red-50",
            text: "text-red-700",
            dot: "bg-red-500",
          },
          Cancelled: {
            bg: "bg-gray-50",
            text: "text-gray-500",
            dot: "bg-gray-400",
          },
        };

        const s = statusStyles[status] ?? statusStyles.Pending;

        return (
          <div className="flex justify-center">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${s.bg} ${s.text}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
              {status}
            </span>
          </div>
        );
      },
    },
    {
      title: "Mode",
      dataIndex: "paymentMode",
      width: 90,
      align: "center",
      render: (mode: string, r) => {
        if (r.status === "Paid" || r.status === "Partial") {
          return (
            <span className="text-[12px] text-gray-600 font-medium">
              {mode || "\u2014"}
            </span>
          );
        }
        if (r.status === "Pending" || r.status === "Overdue") {
          return (
            <span className="text-[11px] text-amber-500 font-medium">
              Unpaid
            </span>
          );
        }
        return <span className="text-[12px] text-gray-300">&mdash;</span>;
      },
    },

    {
      title: "WhatsApp",
      key: "whatsapp",
      width: 90,
      align: "center",
      render: (_: unknown, record: Invoice) => {
        const hasPhone = !!(record.customerPhone || "").replace(/\D/g, "");
        return (
          <Tooltip
            title={
              hasPhone ? "Send WhatsApp reminder" : "No phone number on file"
            }
          >
            <button
              onClick={() => hasPhone && sendInvoiceWhatsApp(record)}
              disabled={!hasPhone}
              className={
                "inline-flex items-center justify-center w-8 h-8 rounded-full transition-all " +
                (hasPhone
                  ? "bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm hover:scale-105"
                  : "bg-gray-100 text-gray-300 cursor-not-allowed")
              }
            >
              <HiOutlineChat size={16} />
            </button>
          </Tooltip>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: 70,
      align: "center",
      render: (_: unknown, record: Invoice) => {
        const isSuperAdmin = userRole === "SUPER_ADMIN";

        const menuItems = [
          {
            key: "view",
            icon: <HiOutlineEye size={14} />,
            label: "View Details",
          },
          {
            key: "print",
            icon: <HiOutlinePrinter size={14} />,
            label: "Print Invoice",
          },

          ...(isSuperAdmin && record.status !== "Cancelled"
            ? [
                { type: "divider" as const },
                {
                  key: "correct",
                  icon: <HiOutlinePencil size={14} />,
                  label: "Correct Payment Mode",
                },
              ]
            : []),

          ...(isSuperAdmin && onDelete
            ? [
                { type: "divider" as const },
                {
                  key: "delete",
                  icon: <HiOutlineTrash size={14} />,
                  label: "Delete Invoice",
                  danger: true,
                },
              ]
            : []),
        ];

        return (
          <Dropdown
            menu={{
              items: menuItems,
              onClick: ({ key, domEvent }) => {
                domEvent.stopPropagation();
                if (key === "view") onView(record);
                else if (key === "print") onPrint(record);
                else if (key === "correct") onCorrect?.(record);
                else if (key === "delete") onDelete?.(record);
              },
            }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <button
              onClick={(e) => e.stopPropagation()}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <HiOutlineDotsVertical size={16} className="text-gray-400" />
            </button>
          </Dropdown>
        );
      },
    },
  ];

  return (
    <div className="space-y-5 py-5">
      <SourceFilter value={sourceFilter} onChange={onSourceFilterChange} />

      {customerName && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-800">
          <span>
            Showing unpaid bills of <strong>{customerName}</strong>
          </span>
          <button
            type="button"
            onClick={onClearCustomer}
            className="font-semibold underline underline-offset-2"
          >
            Show all invoices
          </button>
        </div>
      )}

      <div
        className={`grid gap-4 ${
          canSeeCollected ? "grid-cols-4" : "grid-cols-3"
        }`}
      >
        <StatCard
          icon={<HiClipboardDocumentList size={20} />}
          color="blue"
          label="Total Invoices"
          value={stats.total}
          sub={formatCurrency(stats.totalAmount) + " total"}
        />
        {canSeeCollected && (
          <StatCard
            icon={<HiOutlineCheckCircle size={20} />}
            color="green"
            label="Collected"
            value={formatCurrency(stats.collected)}
            sub={stats.paid + " invoices paid"}
          />
        )}
        <StatCard
          icon={<HiOutlineExclamationCircle size={20} />}
          color="orange"
          label="Pending Amount"
          value={formatCurrency(stats.pendingAmount)}
          sub={stats.pending + " invoices"}
        />
        <StatCard
          icon={<HiOutlineBan size={20} />}
          color="red"
          label="Overdue"
          value={stats.overdue}
          sub="Need attention"
        />
      </div>

      {/* ── Search + Filters ── */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <HiOutlineSearch
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search invoices or customers..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-[13px] placeholder:text-gray-300 focus:outline-none focus:border-[color:var(--brand-400)] focus:ring-2 focus:ring-[color:var(--brand-soft)] transition-all"
          />
        </div>

        {/* Date Range */}
        <div className="w-64">
          <CustomDateRange
            name="dateRange"
            control={control}
            errors={errors}
            size="middle"
            onChange={(val: any) => onDateRangeChange(val)}
          />
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 ml-auto">
          {STATUS_TABS.map((tab) => {
            const isActive =
              (tab.key === "all" && !statusFilter) || statusFilter === tab.key;
            const count =
              tab.key === "all"
                ? stats.total
                : tab.key === "paid"
                ? stats.paid
                : tab.key === "pending"
                ? stats.pending
                : tab.key === "partial"
                ? stats.partial
                : tab.key === "overdue"
                ? stats.overdue
                : 0;
            return (
              <button
                key={tab.key}
                onClick={() =>
                  onStatusFilterChange(tab.key === "all" ? "all" : tab.key)
                }
                className={
                  "px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all " +
                  (isActive
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700")
                }
              >
                {tab.label}
                {count > 0 && (
                  <span
                    className={
                      "ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full " +
                      (isActive
                        ? "bg-[var(--brand-100)] text-[color:var(--brand-hover)]"
                        : "bg-gray-200 text-gray-500")
                    }
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Table ── */}
      <Table<Invoice>
        rowKey="id"
        columns={columns}
        dataSource={filteredInvoices}
        size="middle"
        scroll={{ x: 1140 }}
        onRow={(record) => ({
          onClick: () => onView(record),
          className: "cursor-pointer hover:bg-gray-50/50 transition-colors",
        })}
        pagination={{
          pageSize: 15,
          showSizeChanger: true,
          pageSizeOptions: ["10", "15", "25", "50"],
          showTotal: (total, range) =>
            `Showing ${range[0]}\u2013${range[1]} of ${total}`,
          className: "!mt-4",
        }}
        locale={{
          emptyText: (
            <div className="py-12 flex flex-col items-center gap-2 text-gray-400">
              <HiClipboardDocumentList size={36} className="text-gray-300" />
              <p className="text-[14px] font-medium text-gray-500">
                No invoices found
              </p>
              <p className="text-[12px]">Try clearing search or filters</p>
            </div>
          ),
        }}
      />
    </div>
  );
};

export default InvoicesTab;
