import { useState } from "react";
import { Button, Tooltip } from "antd";
import { HiOutlineLocationMarker, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import type { DeliveryBoy } from "../types/Orders";
import type { DeliveryRoute } from "../types/Routes";
import Assigndropdown from "./Assigndropdown";

const PREVIEW = 4; // stops shown before "Show more"

interface Props {
  route: DeliveryRoute;
  boys: DeliveryBoy[];
  assigning?: boolean;
  onAssign: (boyId: string | null) => void;
  onEdit: () => void;
  onDelete: () => void;
}

const Routecard = ({ route, boys, assigning, onAssign, onEdit, onDelete }: Props) => {
  const [expanded, setExpanded] = useState(false);
  const { stops } = route;
  const shown = expanded ? stops : stops.slice(0, PREVIEW);
  const areas = [...new Set(stops.map((s) => s.area).filter(Boolean))].join(", ");

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-start gap-3 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <HiOutlineLocationMarker className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-slate-900" title={route.name}>
            {route.name}
          </h3>
          <p className="truncate text-xs text-slate-500" title={areas}>
            {stops.length} {stops.length === 1 ? "customer" : "customers"}
            {areas && ` · ${areas}`}
          </p>
        </div>
        <Tooltip title="Edit route">
          <Button
            type="text"
            icon={<HiOutlinePencil size={17} />}
            aria-label={`Edit ${route.name}`}
            onClick={onEdit}
          />
        </Tooltip>
        <Tooltip title="Delete route">
          <Button
            type="text"
            danger
            icon={<HiOutlineTrash size={17} />}
            aria-label={`Delete ${route.name}`}
            onClick={onDelete}
          />
        </Tooltip>
      </header>

      <div className="flex-1 border-t border-slate-100 px-4 py-3">
        <ol className="space-y-2">
          {shown.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2.5 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold tabular-nums text-slate-600">
                {i + 1}
              </span>
              <span className="truncate font-medium text-slate-800">{s.name}</span>
              {s.area && (
                <span className="ml-auto max-w-[45%] shrink-0 truncate text-xs text-slate-500">
                  {s.area}
                </span>
              )}
            </li>
          ))}
        </ol>
        {stops.length > PREVIEW && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className="mt-2 py-1 text-xs font-semibold text-blue-600 hover:underline"
          >
            {expanded ? "Show less" : `Show ${stops.length - PREVIEW} more`}
          </button>
        )}
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
        <span className="text-xs font-semibold text-slate-500">Delivery boy</span>
        <Assigndropdown
          current={route.assignedTo}
          boys={boys}
          saving={assigning}
          onAssign={onAssign}
        />
      </footer>
    </article>
  );
};

export default Routecard;
