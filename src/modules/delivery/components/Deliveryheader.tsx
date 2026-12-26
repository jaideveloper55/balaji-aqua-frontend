import dayjs from "dayjs";
import { HiOutlinePlus, HiOutlineTruck, HiOutlineUserGroup } from "react-icons/hi";
import { todayIST } from "../constants/Orderconstants";
import type { OrderStats } from "../types/Orders";

interface Props {
  stats?: OrderStats;
  /** Leave out to hide "New Order", e.g. on the Route Planning tab. */
  onCreate?: () => void;
  /** Number of delivery boys; undefined while loading. */
  boysCount?: number;
  onManageBoys: () => void;
}

/** The top bar already says "Delivery Management", so this header says what matters today instead. */
function summary(stats?: OrderStats): string {
  if (!stats) return "Create orders, assign delivery boys and track every delivery";
  const { pending, total } = stats.today;
  if (total === 0) return "No deliveries planned for today yet";
  if (pending === 0) return "All of today's deliveries are done 🎉";
  return `${pending} of ${total} ${total === 1 ? "delivery" : "deliveries"} still to go today`;
}

const Deliveryheader = ({ stats, onCreate, boysCount, onManageBoys }: Props) => (
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
        <HiOutlineTruck className="h-6 w-6" />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {dayjs(todayIST()).format("dddd, D MMMM")}
        </p>
        <h2 className="text-xl font-bold leading-tight text-slate-900">
          {summary(stats)}
        </h2>
      </div>
    </div>

    <div className="flex items-center gap-2">
    <button
      type="button"
      onClick={onManageBoys}
      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
    >
      <HiOutlineUserGroup className="h-5 w-5 text-slate-500" />
      Delivery Boys
      {boysCount !== undefined && (
        <span
          className={`rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${
            boysCount === 0 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {boysCount}
        </span>
      )}
    </button>
    {onCreate && (
      <button
        type="button"
        onClick={onCreate}
        className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
      >
        <HiOutlinePlus className="h-5 w-5" />
        New Order
      </button>
    )}
    </div>
  </div>
);

export default Deliveryheader;
