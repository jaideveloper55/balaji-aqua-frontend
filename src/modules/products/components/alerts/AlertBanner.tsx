import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import { HiOutlineChevronDown, HiOutlineExclamation, HiOutlineEyeOff } from "react-icons/hi";
import type { ProductAlert } from "../../types/Product";
import AlertNotificationItem from "./AlertNotificationItem";

const PREVIEW_LIMIT = 4;
const COLLAPSED_KEY = "products:alertsCollapsed";

interface AlertBannerProps {
  alerts: ProductAlert[];
  onDismiss: (productId: string) => void;
  onDismissAll: () => void;
  onAlertClick?: (productId: string) => void;
  onRestock?: (productId: string) => void;
}

export interface AlertBannerHandle {
  /** Expand the panel and scroll it into view. */
  open: () => void;
}

const saveCollapsed = (value: boolean) => {
  try {
    localStorage.setItem(COLLAPSED_KEY, value ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
};

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
};

const AlertBanner = forwardRef<AlertBannerHandle, AlertBannerProps>(
  ({ alerts, onDismiss, onDismissAll, onAlertClick, onRestock }, ref) => {
    const [collapsed, setCollapsed] = useState(readCollapsed);
    const [showAll, setShowAll] = useState(false);
    const sectionRef = useRef<HTMLElement>(null);

    useImperativeHandle(ref, () => ({
      open: () => {
        setCollapsed(false);
        saveCollapsed(false);
        requestAnimationFrame(() =>
          sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
        );
      },
    }));

    const sorted = useMemo(() => {
      const order: Record<string, number> = { critical: 0, warning: 1 };
      return [...alerts].sort(
        (a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9) || a.stock - b.stock,
      );
    }, [alerts]);

    if (sorted.length === 0) return null;

    const outCount = sorted.filter((a) => a.severity === "critical").length;
    const lowCount = sorted.length - outCount;
    const hasCritical = outCount > 0;
    const visible = showAll ? sorted : sorted.slice(0, PREVIEW_LIMIT);
    const hiddenCount = sorted.length - visible.length;

    const toggleCollapsed = () => {
      saveCollapsed(!collapsed);
      setCollapsed(!collapsed);
    };

    const summary = [
      outCount > 0 && `${outCount} out of stock`,
      lowCount > 0 && `${lowCount} running low`,
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <section
        ref={sectionRef}
        aria-labelledby="stock-alerts-title"
        className={`scroll-mt-4 rounded-2xl border bg-white shadow-sm ${
          hasCritical ? "border-red-200" : "border-amber-200"
        }`}
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center gap-3 rounded-t-2xl px-4 py-3 sm:px-5 ${
            collapsed ? "rounded-b-2xl" : ""
          } ${hasCritical ? "bg-red-50/70" : "bg-amber-50/70"}`}
        >
          <span
            aria-hidden
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              hasCritical ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-700"
            }`}
          >
            <HiOutlineExclamation size={18} />
          </span>

          <div className="min-w-0 flex-1">
            <h2 id="stock-alerts-title" className="text-sm font-semibold text-slate-900">
              {sorted.length === 1
                ? "1 product needs restocking"
                : `${sorted.length} products need restocking`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {summary}
              <span className="hidden sm:inline"> — update stock to clear these alerts.</span>
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onDismissAll}
              aria-label="Hide all alerts"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-white hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <HiOutlineEyeOff size={14} aria-hidden />
              <span className="hidden sm:inline">Hide all</span>
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-expanded={!collapsed}
              aria-label={collapsed ? "Show alerts" : "Minimise alerts"}
              aria-controls="stock-alerts-list"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-white hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <span className="hidden sm:inline">{collapsed ? "Show" : "Minimise"}</span>
              <HiOutlineChevronDown
                size={15}
                aria-hidden
                className={`transition-transform duration-200 ${collapsed ? "" : "rotate-180"}`}
              />
            </button>
          </div>
        </div>

        {/* List */}
        {!collapsed && (
          <div id="stock-alerts-list" className="px-3 pb-3 pt-3 sm:px-4">
            <ul className="grid gap-2 lg:grid-cols-2">
              {visible.map((alert) => (
                <AlertNotificationItem
                  key={alert.id}
                  alert={alert}
                  onDismiss={onDismiss}
                  onViewProduct={onAlertClick}
                  onRestock={onRestock}
                />
              ))}
            </ul>

            {sorted.length > PREVIEW_LIMIT && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                {showAll ? "Show fewer" : `Show ${hiddenCount} more`}
                <HiOutlineChevronDown
                  size={13}
                  aria-hidden
                  className={`transition-transform ${showAll ? "rotate-180" : ""}`}
                />
              </button>
            )}
          </div>
        )}
      </section>
    );
  },
);

AlertBanner.displayName = "AlertBanner";

export default AlertBanner;
