import { STATUS_META } from "../constants/Orderconstants";
import type { OrderStatus } from "../types/Orders";

interface Props {
  status: OrderStatus;
  overdue?: boolean;
  late?: boolean;
}

const Orderstatusbadge = ({ status, overdue = false, late = false }: Props) => {
  const meta = overdue
    ? {
        label: "Overdue",
        badge: "bg-red-50 text-red-700 border-red-200",
        dot: "bg-red-500",
      }
    : late
    ? {
        label: "Late",
        badge: "bg-orange-50 text-orange-700 border-orange-200",
        dot: "bg-orange-500 animate-pulse",
      }
    : STATUS_META[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
};

export default Orderstatusbadge;
