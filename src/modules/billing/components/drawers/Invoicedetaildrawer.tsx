import React from "react";
import { Drawer, Tag, Divider, Modal } from "antd";
import {
  HiOutlineDocumentText,
  HiOutlineCash,
  HiOutlineBan,
  HiOutlineExclamationCircle,
} from "react-icons/hi";
import { Invoice } from "../../types/billing";
import { formatRecordedOn } from "../../utils/billDate";
import {
  formatCurrency,
  getCustomerTypeColor,
  getInitials,
  getStatusConfig,
} from "../../utils/Helpers";

interface Props {
  open: boolean;
  invoice: Invoice | null;
  onClose: () => void;
  onPrint: (invoice: Invoice) => void;
  onRecordPayment: (invoice: Invoice) => void;
  onCancel?: (invoice: Invoice) => void;
}

const InvoiceDetailDrawer: React.FC<Props> = ({
  open,
  invoice,
  onClose,
  onRecordPayment,
  onCancel,
}) => {
  const handleCancelClick = () => {
    if (!invoice || !onCancel) return;
    Modal.confirm({
      title: `Cancel invoice ${invoice.invoiceNo}?`,
      icon: <HiOutlineExclamationCircle className="w-5 h-5 text-red-500" />,
      content:
        "This will restore stock and reverse the customer's outstanding balance. This action cannot be undone.",
      okText: "Yes, cancel invoice",
      okType: "danger",
      cancelText: "Keep invoice",
      onOk: () => onCancel(invoice),
    });
  };

  const canCancel =
    !!onCancel &&
    !!invoice &&
    invoice.status !== "Paid" &&
    invoice.status !== "Cancelled";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <HiOutlineDocumentText className="w-5 h-5 text-emerald-600" />
          <span>Invoice Details</span>
        </div>
      }
      width={520}
    >
      {invoice && (
        <div className="space-y-5">
          {/* Invoice number + status */}
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-base font-bold text-gray-900">
                {invoice.invoiceNo}
              </div>
              <div className="text-[12px] text-gray-400 mt-0.5">
                Bill date: {invoice.date}
              </div>
              {invoice.createdAt && <div className="text-[11px] text-gray-500 mt-1">Recorded on: {formatRecordedOn(invoice.createdAt)}</div>}
            </div>
            <Tag
              color={getStatusConfig(invoice.status).color}
              className="text-[12px] px-3 py-0.5"
            >
              {invoice.status}
            </Tag>
          </div>

          {/* Customer */}
          <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xs">
              {getInitials(invoice.customerName)}
            </div>
            <div className="flex-1">
              <div className="font-semibold text-[13px] text-gray-800">
                {invoice.customerName}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-gray-400">
                <span>{invoice.customerId}</span>
                <Tag
                  color={getCustomerTypeColor(invoice.customerType)}
                  className="text-[10px]"
                >
                  {invoice.customerType}
                </Tag>
                {invoice.customerPhone && (
                  <span>· {invoice.customerPhone}</span>
                )}
              </div>
              {invoice.customerGstNumber && invoice.customerType !== "Walk-in" && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                  <span className="uppercase tracking-wide text-emerald-600">Customer GSTIN</span>
                  <span className="font-mono">{invoice.customerGstNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Items */}
          <div>
            <h4 className="text-[12px] font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Items
            </h4>
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 text-[11px] text-gray-500">
                    <th className="text-left px-3 py-2 font-medium">Product</th>
                    <th className="text-center px-3 py-2 font-medium">Qty</th>
                    <th className="text-right px-3 py-2 font-medium">Price</th>
                    <th className="text-right px-3 py-2 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, idx) => (
                    <tr key={idx} className="border-t border-gray-50">
                      <td className="px-3 py-2.5 text-[13px] font-medium text-gray-800">
                        {item.product}
                      </td>
                      <td className="px-3 py-2.5 text-[13px] text-gray-600 text-center">
                        {item.qty}
                      </td>
                      <td className="px-3 py-2.5 text-[13px] text-gray-600 text-right">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="px-3 py-2.5 text-[13px] font-semibold text-gray-900 text-right">
                        {formatCurrency(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="text-gray-500">Subtotal</span>
              <span className="text-gray-700 font-medium">
                {formatCurrency(invoice.subtotal)}
              </span>
            </div>
            {invoice.gst > 0 && (
              <div className="flex justify-between text-[13px]">
                <span className="text-gray-500">GST{invoice.gstRate != null && ` (${invoice.gstRate}%)`}</span>
                <span className="text-gray-700 font-medium">
                  +{formatCurrency(invoice.gst)}
                </span>
              </div>
            )}
            {invoice.discount > 0 && (
              <div className="flex justify-between text-[13px]">
                <span className="text-gray-500">Discount</span>
                <span className="text-emerald-600 font-medium">
                  -{formatCurrency(invoice.discount)}
                </span>
              </div>
            )}
            <Divider className="!my-2" />
            <div className="flex justify-between">
              <span className="text-[14px] font-bold text-gray-900">
                Grand Total
              </span>
              <span className="text-[16px] font-bold text-gray-900">
                {formatCurrency(invoice.grandTotal)}
              </span>
            </div>
            <div className="flex justify-between text-[13px]">
              <span className="text-emerald-600 font-medium">Paid</span>
              <span className="text-emerald-600 font-bold">
                {formatCurrency(invoice.paidAmount)}
              </span>
            </div>
            {invoice.balanceAmount > 0 && (
              <div className="flex justify-between text-[13px]">
                <span className="text-red-500 font-medium">Balance Due</span>
                <span className="text-red-600 font-bold">
                  {formatCurrency(invoice.balanceAmount)}
                </span>
              </div>
            )}
          </div>

          {/* Meta info — Payment Mode, Delivery Mode, Notes each on own row */}
          <div className="flex flex-col gap-2">
            {/* Payment + Delivery side by side */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">
                  Payment Mode
                </div>
                <div className="text-[13px] font-medium text-gray-800">
                  {invoice.paymentMode}
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">
                  Delivery Mode
                </div>
                <div className="text-[13px] font-medium text-gray-800">
                  {invoice.deliveryMode}
                </div>
              </div>
            </div>

            {/* Notes — full width, always visible */}
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">
                Notes
              </div>
              <div
                className={`text-[13px] font-medium ${
                  invoice.notes ? "text-gray-800" : "text-gray-400 italic"
                }`}
              >
                {invoice.notes || "No notes added"}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-2">
            {invoice.balanceAmount > 0 && invoice.status !== "Cancelled" && (
              <button
                onClick={() => onRecordPayment(invoice)}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[13px] flex items-center justify-center gap-2"
              >
                <HiOutlineCash className="w-4 h-4" /> Record Payment for Balance
              </button>
            )}

            {canCancel && (
              <button
                onClick={handleCancelClick}
                className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold text-[13px] flex items-center justify-center gap-2"
              >
                <HiOutlineBan className="w-4 h-4" /> Cancel Invoice
              </button>
            )}

            {invoice.status === "Cancelled" && (
              <div className="w-full py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-500 font-medium text-[12px] flex items-center justify-center gap-2">
                <HiOutlineBan className="w-4 h-4" /> This invoice has been
                cancelled
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default InvoiceDetailDrawer;
