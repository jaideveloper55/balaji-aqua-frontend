import {
  HiOutlineCheckCircle,
  HiOutlineClipboardList,
  HiOutlineClock,
  HiOutlineUserAdd,
} from "react-icons/hi";
import CustomStatCard from "../../../components/common/CustomStatCard";
import type { OrderStats } from "../types/Orders";

export type StatKey = "today" | "delivered" | "overdue" | "unassigned";

interface Props {
  stats?: OrderStats;
  onSelect: (key: StatKey) => void;
}

const Orderstatcards = ({ stats, onSelect }: Props) => {
  const n = (v?: number) => (v === undefined ? "–" : v);

  const t = stats?.today;
  const cards = [
    {
      key: "today" as const,
      label: "Today's Orders",
      icon: HiOutlineClipboardList,
      value: n(t?.total),
      color: "#2563eb",
      bg: "#eff6ff",
      alert: false,
      hint: t ? `${t.pending} to deliver · ${t.cancelled} cancelled` : undefined,
      tooltip: "Every order planned for today – click to see them",
    },
    {
      key: "delivered" as const,
      label: "Delivered Today",
      icon: HiOutlineCheckCircle,
      value: n(t?.delivered),
      color: "#059669",
      bg: "#ecfdf5",
      alert: false,
      hint:
        t && t.total - t.cancelled > 0
          ? `${Math.round(
              (t.delivered / (t.total - t.cancelled)) * 100
            )}% of today done`
          : undefined,
      tooltip: "Click to see today's delivered orders",
    },
    {
      key: "overdue" as const,
      label: "Overdue / Late",
      icon: HiOutlineClock,
      value: n(stats ? stats.overdue + (t?.late ?? 0) : undefined),
      color: "#dc2626",
      bg: "#fef2f2",
      alert: !!stats && stats.overdue + (t?.late ?? 0) > 0,
      hint: stats
        ? `${stats.overdue} from earlier days · ${t?.late ?? 0} late today`
        : undefined,
      tooltip:
        "Overdue: still pending from an earlier day. Late: today's time slot has already ended. Click to review",
    },
    {
      key: "unassigned" as const,
      label: "Not Assigned Today",
      icon: HiOutlineUserAdd,
      value: n(t?.unassigned),
      color: "#d97706",
      bg: "#fffbeb",
      alert: (t?.unassigned ?? 0) > 0,
      hint:
        stats && stats.unassignedOtherDays > 0
          ? `+${stats.unassignedOtherDays} on other days`
          : undefined,
      tooltip: "Today's pending orders with no delivery boy yet – click to assign them",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onSelect(c.key)}
            className="rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            aria-label={`${c.label}: ${c.value}`}
          >
            <CustomStatCard
              icon={<Icon className="h-6 w-6" />}
              label={c.label}
              value={c.value}
              color={c.color}
              bg={c.bg}
              alert={c.alert}
              hint={c.hint}
              tooltip={c.tooltip}
              interactive
            />
          </button>
        );
      })}
    </div>
  );
};

export default Orderstatcards;
