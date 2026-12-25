import type { CustomerJarStatus, JarEntryType } from "../types/JarTracking";

/** Jars not collected for this many days are overdue. Same as the API's OVERDUE_DAYS. */
export const OVERDUE_DAYS = 14;

/** Value used in the "where" list for jars that never left the plant. */
export const PLANT = "PLANT";

export const STATUS_META: Record<
  CustomerJarStatus,
  { label: string; help: string; className: string; dot: string; order: number }
> = {
  overdue: {
    label: "Overdue",
    help: `No empties collected for ${OVERDUE_DAYS} days or more`,
    className: "bg-red-50 text-red-700",
    dot: "bg-red-500",
    order: 0,
  },
  high: {
    label: "Over limit",
    help: "Holding more jars than their limit",
    className: "bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    order: 1,
  },
  ok: {
    label: "On track",
    help: "Within the limit and returning regularly",
    className: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
    order: 2,
  },
  clear: {
    label: "No jars",
    help: "All jars returned",
    className: "bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
    order: 3,
  },
};

export const ENTRY_META: Record<JarEntryType, { label: string; className: string }> = {
  visit: {
    label: "Delivery visit",
    className: "bg-[var(--brand-soft)] text-[color:var(--brand-primary)]",
  },
  damaged: { label: "Damaged", className: "bg-amber-50 text-amber-800" },
  lost: { label: "Lost", className: "bg-red-50 text-red-700" },
  added: { label: "New jars", className: "bg-emerald-50 text-emerald-700" },
};

export const STATUS_OPTIONS = Object.entries(STATUS_META).map(([value, m]) => ({
  value,
  label: m.label,
}));

export const ENTRY_OPTIONS = Object.entries(ENTRY_META).map(([value, m]) => ({
  value,
  label: m.label,
}));
