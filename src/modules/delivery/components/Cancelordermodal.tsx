import { useState } from "react";
import { Button, Input } from "antd";
import { HiOutlineBan } from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import type { Order } from "../types/Orders";

interface Props {
  order: Order;
  saving?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

// One tap for the usual reasons; typing is only needed for something unusual.
const QUICK_REASONS = [
  "Customer not available",
  "Customer cancelled",
  "Shop closed today",
  "Wrong order",
];

const Cancelordermodal = ({ order, saving, onClose, onConfirm }: Props) => {
  const [reason, setReason] = useState("");
  const valid = reason.trim().length >= 3;

  return (
    <CustomModal
      open
      onClose={onClose}
      size="md"
      title={`Cancel ${order.orderNo}?`}
      subtitle={`${order.customer.name} · ${order.itemsSummary}`}
      icon={<HiOutlineBan className="h-5 w-5" />}
      iconTone="red"
      footer={
        <div className="flex justify-end gap-2">
          <Button size="large" className="!rounded-xl" onClick={onClose} disabled={saving}>
            Keep order
          </Button>
          <Button
            size="large"
            danger
            type="primary"
            className="!rounded-xl"
            loading={saving}
            disabled={!valid}
            onClick={() => onConfirm(reason.trim())}
          >
            Cancel order
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="text-sm font-bold text-slate-800">Why is it cancelled?</div>
        <div className="flex flex-wrap gap-2">
          {QUICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                reason === r
                  ? "border-red-500 bg-red-50 text-red-700"
                  : "border-slate-200 text-slate-600 hover:border-red-300"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <Input.TextArea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Or type the reason"
          maxLength={200}
          showCount
          rows={3}
        />
        <p className="text-xs text-slate-500">
          Nothing was billed yet, so stock and the customer's balance stay as they are.
        </p>
      </div>
    </CustomModal>
  );
};

export default Cancelordermodal;
