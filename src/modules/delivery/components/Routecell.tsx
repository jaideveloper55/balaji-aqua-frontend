import { Tooltip } from "antd";
import { HiOutlineLocationMarker } from "react-icons/hi";
import type { OrderRoute } from "../types/Orders";

const stopText = (r: OrderRoute) =>
  r.stop ? `Stop ${r.stop} of ${r.stopCount}` : "Only this order";

/** The route an order goes on, and the customer's stop on it. */
const Routecell = ({ routes }: { routes: OrderRoute[] }) => {
  if (routes.length === 0) return <span className="text-sm text-slate-400">No route</span>;

  const [first, ...others] = routes;
  return (
    // A customer can be on several routes: hover lists them all
    <Tooltip title={routes.map((r) => <div key={r.id}>{`${r.name} · ${stopText(r)}`}</div>)}>
      <div className="mx-auto max-w-[140px]">
        <div className="flex items-center justify-center gap-1 text-sm font-medium text-slate-800">
          <HiOutlineLocationMarker className="h-4 w-4 shrink-0 text-blue-600" />
          <span className="truncate">{first.name}</span>
          {others.length > 0 && (
            <span className="shrink-0 text-xs font-semibold text-slate-500">+{others.length}</span>
          )}
        </div>
        <div className="mt-0.5 text-xs text-slate-500">{stopText(first)}</div>
      </div>
    </Tooltip>
  );
};

export default Routecell;
