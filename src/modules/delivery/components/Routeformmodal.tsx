import { useEffect, useState } from "react";
import { Button } from "antd";
import { useForm, useWatch } from "react-hook-form";
import {
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineExclamation,
  HiOutlineLocationMarker,
  HiOutlineUserAdd,
  HiOutlineX,
} from "react-icons/hi";
import CustomInput from "../../../components/common/CustomInput";
import CustomModal from "../../../components/common/CustomModal";
import CustomSelect from "../../../components/common/CustomSelect";
import type { DeliveryBoy } from "../types/Orders";
import type { DeliveryRoute, RouteFormValues, RoutePayload, RouteStop } from "../types/Routes";
import Confirmmodal from "./Confirmmodal";
import { useEscape } from "../hooks/useEscape";
import Routecustomerpicker from "./Routecustomerpicker";
import Stopnumber from "./Stopnumber";

interface Props {
  /** The route to edit; leave out for a new one. */
  route?: DeliveryRoute;
  /** Customers already ticked on a new route. */
  initialStops?: RouteStop[];
  /** Every other route: names must differ, and shared customers get a label. */
  otherRoutes: DeliveryRoute[];
  boys: DeliveryBoy[];
  boysLoading?: boolean;
  /** The save request is running. The parent closes the form on success. */
  saving?: boolean;
  onClose: () => void;
  onSave: (data: RoutePayload) => void;
  /** Leave out when the person can't add accounts. */
  onAddBoy?: () => void;
  /** A delivery boy just added from this form: pick them. */
  newBoyId?: string | null;
  /** Another modal is open on top, so Esc belongs to that one. */
  covered?: boolean;
}

const ICON_BUTTON =
  "flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent";

const Routeformmodal = ({
  route,
  initialStops = [],
  otherRoutes,
  boys,
  boysLoading,
  saving,
  onClose,
  onSave,
  onAddBoy,
  newBoyId,
  covered,
}: Props) => {
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<RouteFormValues>({
    defaultValues: {
      name: route?.name ?? "",
      assignedToId: route?.assignedTo?.id ?? "",
      stops: route?.stops ?? initialStops,
    },
  });
  const [discarding, setDiscarding] = useState(false);
  const stops = useWatch({ control, name: "stops" });
  const setStops = (next: RouteStop[]) => setValue("stops", next, { shouldDirty: true });
  const noStops = isSubmitted && stops.length === 0;

  const boyListed = boys.some((b) => b.id === newBoyId);
  useEffect(() => {
    if (newBoyId && boyListed) setValue("assignedToId", newBoyId, { shouldDirty: true });
  }, [newBoyId, boyListed, setValue]);

  /** Moves a stop to a new position (1 = first) and keeps it in view. */
  const moveTo = (stop: RouteStop, position: number) => {
    const next = stops.filter((s) => s.id !== stop.id);
    next.splice(position - 1, 0, stop);
    setStops(next);
    requestAnimationFrame(() =>
      document.getElementById(`stop-${stop.id}`)?.scrollIntoView({ block: "nearest" }),
    );
  };

  const save = (v: RouteFormValues) => {
    if (v.stops.length === 0) return; // the message shows from `noStops`
    onSave({
      name: v.name.trim(),
      assignedToId: v.assignedToId || null,
      customerIds: v.stops.map((s) => s.id),
    });
  };

  /** Closes a clean form; asks first when there are unsaved changes. */
  const tryClose = () => {
    if (saving) return;
    if (isDirty) setDiscarding(true);
    else onClose();
  };
  useEscape(!discarding && !covered, tryClose);

  const onOtherRoute = new Map(
    otherRoutes.flatMap((r) => r.stops.map((s) => [s.id, r.name] as const)),
  );

  return (
    <>
      <CustomModal
        open
        onClose={tryClose}
        closeOnEsc={false} // useEscape asks first
        size="5xl"
        title={route ? `Edit ${route.name}` : "New Route"}
        subtitle="Name the route, tick its customers and pick who delivers"
        icon={<HiOutlineLocationMarker className="h-5 w-5" />}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-slate-600">
              {stops.length === 0
                ? "No customers added yet"
                : `${stops.length} ${stops.length === 1 ? "customer" : "customers"} on this route`}
            </span>
            <div className="flex gap-2">
              <Button
                size="large"
                className="!rounded-xl"
                disabled={saving}
                onClick={tryClose}
              >
                Cancel
              </Button>
              <Button
                size="large"
                type="primary"
                className="!rounded-xl"
                loading={saving}
                htmlType="submit"
                form="route-form"
              >
                {route ? "Save Changes" : "Create Route"}
              </Button>
            </div>
          </div>
        }
      >
        <form
          id="route-form"
          onSubmit={handleSubmit(save)}
          // Enter in a search box must not save the route
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
          }}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CustomInput
              name="name"
              label="Route name"
              isrequired
              control={control}
              errors={errors}
              size="large"
              autoFocus
              placeholder="e.g. Anna Nagar Morning"
              transformValue={(v) => v.slice(0, 50)}
              rules={{
                validate: (v: string) => {
                  const name = v.trim().toLowerCase();
                  if (!name) return "Please enter a route name";
                  return (
                    !otherRoutes.some((r) => r.name.toLowerCase() === name) ||
                    "Another route already has this name"
                  );
                },
              }}
            />
            <div>
              <CustomSelect
                name="assignedToId"
                label="Delivery boy"
                control={control}
                errors={errors}
                size="large"
                isLoading={boysLoading}
                placeholder="Assign later"
                options={boys.map((b) => ({
                  value: b.id,
                  label: b.phone ? `${b.name} · ${b.phone}` : b.name,
                }))}
                notFoundContent={
                  <p className="py-4 text-center text-sm text-slate-500">No delivery boys yet</p>
                }
              />
              {onAddBoy && (
                <button
                  type="button"
                  onClick={onAddBoy}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--brand-primary)] hover:underline"
                >
                  <HiOutlineUserAdd size={13} />
                  Add delivery boy
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section>
              <h3 className="text-sm font-bold text-slate-800">Choose customers</h3>
              <p className="mb-2.5 text-xs text-slate-500">Pick an area, then tick all to add it quickly</p>
              <Routecustomerpicker stops={stops} otherRoutes={onOtherRoute} onChange={setStops} />
            </section>

            <section>
              <h3 className="text-sm font-bold text-slate-800">Delivery order</h3>
              <p className="mb-2.5 text-xs text-slate-500">Type a stop number to move a customer, or use the arrows</p>
              {stops.length === 0 ? (
                <div
                  className={`rounded-xl border border-dashed px-4 py-12 text-center text-sm ${
                    noStops ? "border-red-300 bg-red-50 text-red-600" : "border-slate-300 text-slate-500"
                  }`}
                >
                  {noStops ? "Tick at least one customer" : "Customers you tick will show here"}
                </div>
              ) : (
                <ol className="max-h-[350px] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                  {stops.map((s, i) => (
                    <li key={s.id} id={`stop-${s.id}`} className="flex items-center gap-3 px-3 py-2">
                      <Stopnumber
                        name={s.name}
                        position={i + 1}
                        total={stops.length}
                        onMove={(position) => moveTo(s, position)}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
                        <p className="truncate text-xs text-slate-500">{s.area || s.phone}</p>
                      </div>
                      <div className="flex shrink-0">
                        <button
                          type="button"
                          aria-label={`Move ${s.name} up`}
                          disabled={i === 0}
                          onClick={() => moveTo(s, i)}
                          className={ICON_BUTTON}
                        >
                          <HiOutlineChevronUp size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${s.name} down`}
                          disabled={i === stops.length - 1}
                          onClick={() => moveTo(s, i + 2)}
                          className={ICON_BUTTON}
                        >
                          <HiOutlineChevronDown size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${s.name}`}
                          onClick={() => setStops(stops.filter((x) => x.id !== s.id))}
                          className={`${ICON_BUTTON} hover:!bg-red-50 hover:text-red-600`}
                        >
                          <HiOutlineX size={16} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </form>
      </CustomModal>

      {discarding && (
        <Confirmmodal
          title={route ? "Discard your changes?" : "Discard this route?"}
          message={
            route ? `${route.name} will stay as it was.` : "Everything you entered will be lost."
          }
          icon={<HiOutlineExclamation className="h-5 w-5" />}
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onClose={() => setDiscarding(false)}
          onConfirm={onClose}
        />
      )}
    </>
  );
};

export default Routeformmodal;
