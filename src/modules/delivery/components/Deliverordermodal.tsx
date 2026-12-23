import { useState } from "react";
import { Button, InputNumber, Switch } from "antd";
import {
  HiOutlineCheckCircle,
  HiOutlineInformationCircle,
} from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import { formatINR } from "../constants/Orderconstants";
import type { DeliverOrderPayload, Order } from "../types/Orders";

interface Props {
  order: Order;
  saving?: boolean;
  onClose: () => void;
  onConfirm: (payload: DeliverOrderPayload) => void;
}

// Confirm a delivery. The quantities start as ordered; change them only if the customer
// took fewer (or none) of something. Confirming creates the bill on the server.
const Deliverordermodal = ({ order, saving, onClose, onConfirm }: Props) => {
  const [qty, setQty] = useState<Record<string, number>>(() =>
    Object.fromEntries(order.items.map((i) => [i.productId, i.qty]))
  );
  const [gst, setGst] = useState(false);

  const lines = order.items.map((i) => {
    const q = qty[i.productId] ?? 0;
    return { ...i, delivered: q, total: q * (i.unitPrice ?? 0) };
  });
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const nothing = lines.every((l) => l.delivered === 0);
  const changed = lines.some((l) => l.delivered !== l.qty);

  const confirm = () =>
    onConfirm({
      // send quantities only when they differ, so "as ordered" stays the simple case
      items: changed
        ? lines.map((l) => ({ productId: l.productId, quantity: l.delivered }))
        : undefined,
      gstEnabled: gst,
    });

  return (
    <CustomModal
      open
      onClose={onClose}
      size="lg"
      title={`Deliver ${order.orderNo}`}
      subtitle={`${order.customer.name} · ${order.customer.phone}`}
      icon={<HiOutlineCheckCircle className="h-5 w-5" />}
      iconTone="green"
      footer={
        <div className="flex justify-end gap-2">
          <Button size="large" className="!rounded-xl" onClick={onClose} disabled={saving}>
            Not yet
          </Button>
          <Button
            size="large"
            type="primary"
            className="!rounded-xl !bg-emerald-600 hover:!bg-emerald-700"
            loading={saving}
            disabled={nothing}
            onClick={confirm}
          >
            Deliver & Bill {formatINR(subtotal)}
            {gst ? " + GST" : ""}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-2 text-sm font-bold text-slate-800">What was handed over?</div>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {lines.map((l) => (
              <div key={l.productId} className="flex items-center gap-3 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-800">{l.name}</div>
                  <div className="text-xs text-slate-500">
                    Ordered {l.qty} · {formatINR(l.unitPrice ?? 0)} each
                  </div>
                </div>
                <InputNumber
                  min={0}
                  max={9999}
                  precision={0}
                  value={l.delivered}
                  onChange={(v) =>
                    setQty((q) => ({ ...q, [l.productId]: Math.max(0, Number(v) || 0) }))
                  }
                  className={`!w-24 ${l.delivered !== l.qty ? "!border-amber-400" : ""}`}
                  aria-label={`Delivered quantity of ${l.name}`}
                />
                <div className="w-20 text-right text-sm font-semibold text-slate-900">
                  {formatINR(l.total)}
                </div>
              </div>
            ))}
          </div>
          {nothing && (
            <p className="mt-2 text-xs font-medium text-red-600">
              Nothing was delivered. Cancel the order instead.
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5">
          <span className="text-sm font-medium text-slate-700">Add GST to this bill</span>
          <Switch checked={gst} onChange={setGst} />
        </label>

        <div className="flex gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-800">
          <HiOutlineInformationCircle className="h-4 w-4 shrink-0" />
          <div>
            This creates a bill for {order.customer.name}, reduces stock, and adds the amount to
            their outstanding balance. Collect payment in Billing → Payments.
          </div>
        </div>
      </div>
    </CustomModal>
  );
};

export default Deliverordermodal;
