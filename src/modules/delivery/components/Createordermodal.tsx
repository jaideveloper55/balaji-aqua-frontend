import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { Button, DatePicker } from "antd";
import dayjs from "dayjs";
import {
  HiOutlineClipboardList,
  HiOutlineExclamation,
  HiOutlinePlus,
  HiOutlineUserAdd,
} from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import CustomSelect from "../../../components/common/CustomSelect";
import {
  SLOT_OPTIONS,
  addDays,
  formatINR,
  slotValueOf,
  splitSlot,
  todayIST,
} from "../constants/Orderconstants";
import { DELIVERY_KEYS, getDeliveryOptionsApi } from "../api/Delivery.api";
import type {
  DeliveryOptions,
  Order,
  OrderFormValues,
  OrderPayload,
  PickerCustomer,
} from "../types/Orders";
import Customerpicker from "../components/Customerpicker";
import Productpicker, {
  qtyKey,
  toQty,
  type PickerProduct,
} from "../components/Productpicker";
import { customerRoutes, useRoutes, useSaveRoute } from "../hooks/useRoutes";
import { useEscape } from "../hooks/useEscape";
import type { DeliveryRoute, RoutePayload } from "../types/Routes";
import Confirmmodal from "./Confirmmodal";
import Routeformmodal from "./Routeformmodal";
import CustomTextArea from "../../../components/common/Customtextarea";

const DAY = "YYYY-MM-DD";

interface Props {
  open: boolean;
  /** Give an order to EDIT it; leave out to create a new one. */
  order?: Order | null;
  /** The save request is running: lock the Save button. The page closes the modal on success. */
  saving?: boolean;
  onClose: () => void;
  /** Called with the finished form when the person presses Save. */
  onSave: (payload: OrderPayload) => void;
  /** Opens "Add delivery boy"; leave out when the person can't add accounts. */
  onAddBoy?: () => void;
  /** A delivery boy just added from this form: pick them. */
  newBoyId?: string | null;
  /** Another modal is open on top, so Esc belongs to that one. */
  covered?: boolean;
}

// Small section title used on both sides of the form.
const Section = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="mb-2.5">
    <h3 className="text-sm font-bold text-slate-800">{title}</h3>
    {hint && <p className="text-xs text-slate-500">{hint}</p>}
  </div>
);

const NO_PRODUCTS = "Add at least one product – tap + next to a product.";

const Createordermodal = ({
  open,
  order,
  saving,
  onClose,
  onSave,
  onAddBoy,
  newBoyId,
  covered,
}: Props) => {
  const isEdit = !!order;
  const today = todayIST();
  const tomorrow = addDays(today, 1);

  const { data: routes = [], isLoading: routesLoading } = useRoutes();
  const saveRoute = useSaveRoute();

  // ── Form ──────────────────────────────────────────────────────────────────────────────────────
  // Start values: blank for a new order, the order's own values when editing.
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<OrderFormValues>({
    defaultValues: {
      customerId: order?.customerId ?? "",
      customerSearch: "",
      deliveryDate: order?.deliveryDate ?? today,
      slot: order ? slotValueOf(order) : "",
      routeId: order?.routes[0]?.id ?? "",
      assignedToId: order?.assignedTo?.id ?? "",
      note: order?.note ?? "",
      productSearch: "",
      qty: Object.fromEntries(
        (order?.items ?? []).map((i) => [qtyKey(i.productId), String(i.qty)])
      ),
    },
  });

  // The full customer object lives here (the form only stores the id) so we can show phone, dues...
  const [customer, setCustomer] = useState<PickerCustomer | null>(
    order
      ? {
          id: order.customer.id,
          name: order.customer.name,
          phone: order.customer.phone,
          area: order.customer.area,
        }
      : null
  );
  const [itemsError, setItemsError] = useState("");

  const customerId = watch("customerId");
  const deliveryDate = watch("deliveryDate");
  const routeId = watch("routeId");
  const assignedToId = watch("assignedToId");
  const qty = watch("qty");
  const productSearch = useWatch({ control, name: "productSearch" }) ?? "";

  // ── Products with THIS customer's rates (+ delivery boys) from the API ──────────────────────────
  const { data: options, isLoading: optionsLoading } = useQuery<DeliveryOptions>({
    queryKey: [...DELIVERY_KEYS.options, customerId || "none"],
    queryFn: () =>
      getDeliveryOptionsApi(customerId || undefined).then((r) => r.data),
    staleTime: 1000 * 60,
  });

  // Editing: this order already holds its own units, so count them as available to it again.
  const heldByThisOrder = new Map(
    order?.stockReserved ? order.items.map((i) => [i.productId, i.qty]) : []
  );
  const products: PickerProduct[] = (options?.products ?? []).map((p) => ({
    ...p,
    stock: p.stock + (heldByThisOrder.get(p.id) ?? 0),
  }));
  // A product on the order may have been switched off since. Keep it visible (marked
  // unavailable) at its booked price, so saving doesn't silently drop it.
  if (order && options) {
    for (const i of order.items) {
      if (products.some((p) => p.id === i.productId)) continue;
      products.push({
        id: i.productId,
        name: i.name,
        unit: i.unit,
        basePrice: i.unitPrice ?? 0,
        unitPrice: i.unitPrice ?? 0,
        isSpecialRate: false,
        stock: 0,
        unavailable: true,
      });
    }
  }

  // ── Live totals ───────────────────────────────────────────────────────────────────────────────
  // NOT useMemo on purpose: react-hook-form's watch("qty") returns the SAME object after a nested
  // value changes, so a memo keyed on `qty` would never recalculate (the total would stay at ₹0).
  // A loop over at most a few dozen products is free.
  const lines = products
    .map((p) => ({ product: p, quantity: toQty(qty?.[qtyKey(p.id)]) }))
    .filter((l) => l.quantity > 0);
  const units = lines.reduce((s, l) => s + l.quantity, 0);
  const estimate = lines.reduce(
    (s, l) => s + l.quantity * l.product.unitPrice,
    0
  );

  // The "add at least one product" message goes away as soon as a product is added.
  useEffect(() => {
    if (lines.length > 0) setItemsError("");
  }, [lines.length]);

  const setQty = (productId: string, next: number) =>
    setValue(
      `qty.${qtyKey(productId)}` as `qty.${string}`,
      next > 0 ? String(Math.min(next, 9999)) : "",
      {
        shouldDirty: true,
      }
    );

  // A delivery boy added from this form is picked as soon as they show up in the list.
  const boyListed = (options?.boys ?? []).some((b) => b.id === newBoyId);
  useEffect(() => {
    if (newBoyId && boyListed) {
      setValue("assignedToId", newBoyId, { shouldDirty: true });
    }
  }, [newBoyId, boyListed, setValue]);

  // ── Route ─────────────────────────────────────────────────────────────────────────────────────
  const usualRoutes = customerRoutes(routes, customerId);
  const isUsualRoute = usualRoutes.some((r) => r.id === routeId);

  /** Fills in the route's delivery boy. `keepBoy` leaves one the person chose by hand. */
  const applyRoute = (next?: DeliveryRoute, keepBoy = false) => {
    setValue("routeId", next?.id ?? "", { shouldDirty: true });
    const oldBoy = routes.find((r) => r.id === routeId)?.assignedTo?.id;
    const fromOldRoute = !assignedToId || assignedToId === oldBoy;
    const nextBoy = (options?.boys ?? []).find((b) => b.id === next?.assignedTo?.id)?.id ?? "";
    if (fromOldRoute || (nextBoy && !keepBoy))
      setValue("assignedToId", nextBoy, { shouldDirty: true });
  };

  const [routeChosen, setRouteChosen] = useState(false); // by hand, for this customer
  const chooseRoute = (next?: DeliveryRoute) => {
    applyRoute(next);
    setRouteChosen(true);
  };

  const [creatingRoute, setCreatingRoute] = useState(false);
  const createRoute = (data: RoutePayload) =>
    saveRoute.mutate(
      { data },
      {
        onSuccess: (route) => {
          chooseRoute(route); // the new route is picked straight away
          setCreatingRoute(false);
        },
      },
    );

  // ── Choices for the delivery boy dropdown ─────────────────────────────────────────────────────
  const boyOptions = (options?.boys ?? []).map((b) => ({
    value: b.id,
    label: b.phone ? `${b.name} · ${b.phone}` : b.name,
  }));

  // ── Save ──────────────────────────────────────────────────────────────────────────────────────
  // Runs when a field rule failed (e.g. no customer). We still say "no products" in the same go,
  // so the person fixes everything in ONE pass instead of finding errors one submit at a time.
  const onInvalid = () => {
    if (lines.length === 0) setItemsError(NO_PRODUCTS);
  };

  const onSubmit = (v: OrderFormValues) => {
    if (lines.length === 0) {
      setItemsError(NO_PRODUCTS);
      return;
    }
    // Booking holds stock, so never ask for more than is available (the server refuses it too)
    const tooMany = lines.filter(
      (l) => !l.product.unavailable && l.quantity > l.product.stock
    );
    if (tooMany.length > 0) {
      setItemsError(
        `Not enough stock: ${tooMany
          .map((l) =>
            l.product.stock > 0
              ? `${l.product.name} (only ${l.product.stock} available)`
              : `${l.product.name} (out of stock)`
          )
          .join(", ")}. Lower the quantity to continue.`
      );
      return;
    }
    const payload: OrderPayload = {
      customerId: v.customerId,
      items: lines.map((l) => ({
        productId: l.product.id,
        quantity: l.quantity,
      })),
      deliveryDate: v.deliveryDate,
      ...splitSlot(v.slot), // "10:00-12:00" -> slotFrom + slotTo (both null = any time)
      // Left out unless chosen by hand, so the order follows its customer's usual route
      routeId: routeChosen ? v.routeId || null : undefined,
      assignedToId: v.assignedToId || null,
      note: v.note.trim() || null,
    };
    onSave(payload);
    // No onClose() here: the page closes the modal once the server has saved it,
    // so a server error keeps everything the person typed.
  };

  // ── Closing: ask before throwing away typed work ──────────────────────────────────────────────
  const [discarding, setDiscarding] = useState(false);
  const tryClose = () => (isDirty ? setDiscarding(true) : onClose());
  useEscape(!discarding && !creatingRoute && !covered, tryClose);

  const dateIsCustom =
    !!deliveryDate && deliveryDate !== today && deliveryDate !== tomorrow;

  // ── Render ────────────────────────────────────────────────────────────────────────────────────
  return (
    <>
      <CustomModal
        open={open}
        onClose={tryClose}
        closeOnEsc={false} // useEscape asks first
        size="5xl"
        title={isEdit ? `Edit ${order!.orderNo}` : "New Delivery Order"}
        subtitle={
          isEdit
            ? `${order!.customer.name} · only pending orders can be edited`
            : "Choose a customer, add products and pick who delivers"
        }
        icon={<HiOutlineClipboardList className="h-5 w-5" />}
        iconTone="blue"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              {lines.length > 0 ? (
                <span className="text-slate-600">
                  <b className="text-slate-900">{lines.length}</b>{" "}
                  {lines.length === 1 ? "product" : "products"} ·{" "}
                  <b className="text-slate-900">{units}</b>{" "}
                  {units === 1 ? "unit" : "units"} · Est.{" "}
                  <b className="text-slate-900">{formatINR(estimate)}</b>
                </span>
              ) : (
                <span className="text-slate-400">No products added yet</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                size="large"
                className="!rounded-xl"
                onClick={tryClose}
              >
                Cancel
              </Button>
              {/* form="order-form" lets a button in the footer submit the form in the body */}
              <Button
                size="large"
                type="primary"
                className="!rounded-xl"
                htmlType="submit"
                form="order-form"
                loading={saving}
              >
                {isEdit ? "Save Changes" : "Create Order"}
              </Button>
            </div>
          </div>
        }
      >
        <form
          id="order-form"
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          // Enter inside a search box must NOT submit the whole order.
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              (e.target as HTMLElement).tagName === "INPUT"
            )
              e.preventDefault();
          }}
          className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
        >
          {/* ───────────────── LEFT: who, when, who delivers ───────────────── */}
          <div className="space-y-5">
            <div>
              <Section title="Customer" />
              <Customerpicker
                control={control}
                errors={errors}
                customer={customer}
                locked={isEdit}
                error={errors.customerId?.message}
                onSelect={(c) => {
                  setCustomer(c);
                  setRouteChosen(false);
                  setValue("customerId", c.id, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                  setValue("customerSearch", "");
                  applyRoute(customerRoutes(routes, c.id)[0], true);
                }}
                onClear={() => {
                  setCustomer(null);
                  setValue("customerId", "", { shouldDirty: true });
                  applyRoute(undefined, true);
                }}
              />
              {/* Registered so "customerId" is validated like every other field. */}
              <input
                type="hidden"
                {...control.register("customerId", {
                  required: "Please choose a customer",
                })}
              />
            </div>

            <div>
              <Section title="Delivery day" />
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: "Today", value: today },
                  { label: "Tomorrow", value: tomorrow },
                ].map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() =>
                      setValue("deliveryDate", d.value, { shouldDirty: true })
                    }
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                      deliveryDate === d.value
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
                <DatePicker
                  size="large"
                  allowClear={false}
                  placeholder="Pick a date"
                  format="D MMM YYYY"
                  value={dateIsCustom ? dayjs(deliveryDate) : null}
                  // Past days are blocked (the API will refuse them too).
                  disabledDate={(d) => d.isBefore(dayjs(today), "day")}
                  onChange={(d) =>
                    d &&
                    setValue("deliveryDate", d.format(DAY), { shouldDirty: true })
                  }
                  className={`!rounded-xl max-sm:!w-full ${
                    dateIsCustom ? "!border-blue-600" : ""
                  }`} // full width on a phone
                />
              </div>
              {deliveryDate < today && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <HiOutlineExclamation className="h-4 w-4" />
                  This order is overdue. Pick a new day to reschedule it, or save
                  to keep the old day.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Section title="Time slot" />
                <CustomSelect
                  name="slot"
                  control={control}
                  errors={errors}
                  size="large"
                  placeholder="Any time"
                  options={SLOT_OPTIONS}
                />
              </div>
              <div>
                <Section title="Route" />
                <CustomSelect
                  name="routeId"
                  control={control}
                  errors={errors}
                  size="large"
                  placeholder="No route"
                  isLoading={routesLoading}
                  onChange={(id) => chooseRoute(routes.find((r) => r.id === id))}
                  options={routes.map((r) => ({ value: r.id, label: r.name }))}
                  notFoundContent={
                    <p className="px-2 py-4 text-center text-xs text-slate-500">
                      No routes yet
                    </p>
                  }
                />
                <button
                  type="button"
                  onClick={() => setCreatingRoute(true)}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--brand-primary)] hover:underline"
                >
                  <HiOutlinePlus size={13} />
                  Create route
                </button>
                {customer && routeId && (
                  <p className="mt-1 text-xs text-slate-500">
                    {isUsualRoute ? "The customer’s usual route" : "Only for this order"}
                  </p>
                )}
              </div>
              {/* Full width: name and phone number both fit */}
              <div className="sm:col-span-2">
                <Section title="Delivery boy" />
                <CustomSelect
                  name="assignedToId"
                  control={control}
                  errors={errors}
                  size="large"
                  placeholder="Assign later"
                  options={boyOptions}
                  notFoundContent={
                    <div className="flex flex-col items-center gap-2 px-2 py-4 text-center">
                      <p className="text-sm font-semibold text-slate-700">
                        No delivery boys yet
                      </p>
                      {onAddBoy ? (
                        <Button
                          type="primary"
                          size="small"
                          icon={<HiOutlineUserAdd size={14} />}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={onAddBoy}
                          className="!rounded-lg"
                        >
                          Add delivery boy
                        </Button>
                      ) : (
                        <p className="text-xs text-slate-500">
                          Ask an Admin to add one. You can still save and
                          assign later.
                        </p>
                      )}
                    </div>
                  }
                />
                {onAddBoy && boyOptions.length > 0 && (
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

            <CustomTextArea
              name="note"
              control={control}
              errors={errors}
              label="Note for the delivery boy (optional)"
              placeholder="e.g. Ring the bell twice, deliver to the 2nd floor"
              rows={3}
              maxLength={300}
              showCount
            />
          </div>

          {/* ───────────────── RIGHT: products ───────────────── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-start justify-between gap-3">
              <Section
                title="Products"
                hint={
                  customer
                    ? `Showing ${customer.name.split(" ")[0]}’s prices`
                    : "Choose a customer to see their special rates"
                }
              />
              {lines.length > 0 && (
                <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {lines.length} added
                </span>
              )}
            </div>

            <Productpicker
              control={control}
              errors={errors}
              products={products}
              loading={optionsLoading}
              qty={qty}
              search={productSearch}
              onStep={setQty}
            />

            {itemsError && (
              <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                <HiOutlineExclamation className="h-4 w-4 shrink-0" />
                {itemsError}
              </p>
            )}

            <div className="mt-4 flex items-end justify-between rounded-xl bg-slate-50 px-4 py-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Estimated total
                </div>
                <div className="text-[11px] text-slate-400">
                  The final bill is made at delivery
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {formatINR(estimate)}
              </div>
            </div>
          </div>
        </form>
      </CustomModal>

      {creatingRoute && (
        <Routeformmodal
          initialStops={
            customer
              ? [{ id: customer.id, name: customer.name, phone: customer.phone, area: customer.area ?? "" }]
              : []
          }
          otherRoutes={routes}
          boys={options?.boys ?? []}
          boysLoading={optionsLoading}
          saving={saveRoute.isPending}
          onClose={() => setCreatingRoute(false)}
          onSave={createRoute}
        />
      )}

      {discarding && (
        <Confirmmodal
          title={isEdit ? "Discard your changes?" : "Discard this order?"}
          message={
            isEdit
              ? `${order!.orderNo} will stay exactly as it was saved.`
              : "Everything you entered will be lost."
          }
          icon={<HiOutlineExclamation className="h-5 w-5" />}
          confirmLabel={isEdit ? "Discard changes" : "Discard"}
          cancelLabel="Keep editing"
          onClose={() => setDiscarding(false)}
          onConfirm={onClose}
        />
      )}
    </>
  );
};

export default Createordermodal;
