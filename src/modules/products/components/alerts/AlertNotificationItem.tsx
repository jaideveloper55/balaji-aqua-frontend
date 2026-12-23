import React, { useState } from "react";
import { Tooltip } from "antd";
import { HiOutlineX, HiOutlinePencilAlt } from "react-icons/hi";
import type { ProductAlert } from "../../types/Product";

// Friendly, full unit names (the API sends GRAM, MILLILITRE, PCS…).
const UNIT_LABELS: Record<string, string> = {
  PCS: "pcs", PIECE: "pcs", PIECES: "pcs",
  LITRE: "L", LITER: "L", ML: "ml", MILLILITRE: "ml", MILLILITER: "ml",
  KG: "kg", KILOGRAM: "kg", GRAM: "g", G: "g",
  BOX: "box", CARTON: "carton",
};
const unitLabel = (unit?: string) =>
  UNIT_LABELS[unit?.toUpperCase() ?? ""] ?? unit?.toLowerCase() ?? "";

const TONE = {
  critical: {
    dot: "bg-red-500",
    chip: "bg-red-50 text-red-700 ring-red-200",
    bar: "bg-red-500",
    label: "Out of stock",
  },
  warning: {
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-800 ring-amber-200",
    bar: "bg-amber-500",
    label: "Running low",
  },
} as const;

interface AlertNotificationItemProps {
  alert: ProductAlert;
  onDismiss: (productId: string) => void;
  onViewProduct?: (productId: string) => void;
  onRestock?: (productId: string) => void;
}

const AlertNotificationItem: React.FC<AlertNotificationItemProps> = ({
  alert,
  onDismiss,
  onViewProduct,
  onRestock,
}) => {
  const [leaving, setLeaving] = useState(false);
  const tone = TONE[alert.severity] ?? TONE.warning;
  const unit = unitLabel(alert.unit);
  const min = alert.minStock > 0 ? alert.minStock : 0;
  // Fill relative to the minimum level; out of stock shows an empty track.
  const fill = min > 0 ? Math.min(100, Math.round((alert.stock / min) * 100)) : 0;

  const stockText =
    alert.stock <= 0 ? "None left" : min > 0 ? `${alert.stock} of ${min} ${unit}` : `${alert.stock} ${unit} left`;

  const dismiss = () => {
    setLeaving(true);
    window.setTimeout(() => onDismiss(alert.productId), 160);
  };

  return (
    <li
      className={`group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 transition-all duration-150 hover:border-slate-300 hover:shadow-sm ${
        leaving ? "-translate-x-1 opacity-0" : "opacity-100"
      }`}
    >
      <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${tone.dot}`} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {onViewProduct ? (
            <button
              type="button"
              onClick={() => onViewProduct(alert.productId)}
              className="truncate rounded text-left text-sm font-semibold text-slate-800 hover:text-slate-950 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              {alert.productName}
            </button>
          ) : (
            <span className="truncate text-sm font-semibold text-slate-800">{alert.productName}</span>
          )}
          <span className="font-mono text-[11px] text-slate-400">{alert.sku}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${tone.chip}`}>
            {tone.label}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2.5">
          <div
            className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-slate-100 sm:w-32"
            role="meter"
            aria-label={`${alert.productName} stock level`}
            aria-valuemin={0}
            aria-valuemax={min || 1}
            aria-valuenow={Math.max(0, alert.stock)}
          >
            <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${fill}%` }} />
          </div>
          <span className="whitespace-nowrap text-xs text-slate-500 tabular-nums">
            {stockText}
            {alert.stock > 0 && min > 0 && <span className="hidden sm:inline"> minimum</span>}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {onRestock && (
          <button
            type="button"
            onClick={() => onRestock(alert.productId)}
            aria-label={`Update stock for ${alert.productName}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <HiOutlinePencilAlt size={14} aria-hidden />
            <span className="hidden sm:inline">Update stock</span>
          </button>
        )}
        <Tooltip title="Hide this alert">
          <button
            type="button"
            onClick={dismiss}
            aria-label={`Hide alert for ${alert.productName}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <HiOutlineX size={15} />
          </button>
        </Tooltip>
      </div>
    </li>
  );
};

export default AlertNotificationItem;
