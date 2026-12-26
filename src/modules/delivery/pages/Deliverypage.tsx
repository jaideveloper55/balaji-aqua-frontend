import { useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { HiOutlineClipboardList, HiOutlineLocationMarker } from "react-icons/hi";
import CustomTabs from "../../../components/common/CustomTabs";
import {
  successNotification,
  errorNotification,
} from "../../../components/common/Notification";
import { dayLabel, formatINR, todayIST } from "../constants/Orderconstants";
import {
  DELIVERY_KEYS,
  apiErrorMessage,
  assignDeliveryOrderApi,
  cancelDeliveryOrderApi,
  createDeliveryOrderApi,
  deliverDeliveryOrderApi,
  getDeliveryOptionsApi,
  getDeliveryOrdersApi,
  getDeliveryStatsApi,
  refreshAfterBilling,
  refreshDelivery,
  updateDeliveryOrderApi,
} from "../api/Delivery.api";
import type {
  DeliverOrderPayload,
  DeliveryOptions,
  Order,
  OrderFilters,
  OrderListResponse,
  OrderPayload,
  OrderStats,
  OrderStatus,
} from "../types/Orders";
import Deliveryheader from "../components/Deliveryheader";
import Orderfilterbar from "../components/Orderfilterbar";
import Orderstatcards, { StatKey } from "../components/Orderstatcards";
import Orderstatustabs from "../components/Orderstatustabs";
import Ordertable from "../components/Ordertable";
import Createordermodal from "../components/Createordermodal";
import Deliverordermodal from "../components/Deliverordermodal";
import Cancelordermodal from "../components/Cancelordermodal";
import Deliveryboysmodal from "../components/Deliveryboysmodal";
import Adddeliveryboymodal from "../components/Adddeliveryboymodal";
import Routeplanner from "../components/Routeplanner";
import { useRoutes } from "../hooks/useRoutes";
import { useAuthStore } from "../../../store/auth.store";

// The office mostly cares about TODAY, so the page starts there.
const initialFilters = (): OrderFilters => ({
  dateFrom: todayIST(),
  dateTo: todayIST(),
  page: 1,
  limit: 10,
});

const EMPTY_COUNTS = { all: 0, PENDING: 0, DELIVERED: 0, CANCELLED: 0 };

const TABS = [
  { key: "orders", label: "Orders", icon: <HiOutlineClipboardList size={15} /> },
  { key: "routes", label: "Route Planning", icon: <HiOutlineLocationMarker size={15} /> },
];

const DeliveryPage = () => {
  const queryClient = useQueryClient();

  // ── State ─────────────────────────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState("orders");
  const [filters, setFilters] = useState<OrderFilters>(initialFilters);
  const [createOpen, setCreateOpen] = useState(false); // New Order modal
  const [boysOpen, setBoysOpen] = useState(false); // Delivery Boys list
  const [addBoyOpen, setAddBoyOpen] = useState(false); // Add Delivery Boy form
  const [newBoyId, setNewBoyId] = useState<string | null>(null); // just added from the order form
  // The backend lets Super Admins and Admins create Delivery Boy accounts (an Admin only for
  // their own companies). Editing/removing accounts stays in User Access, Super Admin only.
  const role = useAuthStore((s) => s.user?.role);
  const canAddBoys = role === "SUPER_ADMIN" || role === "ADMIN";
  const canManageUsers = role === "SUPER_ADMIN";
  const [editOrder, setEditOrder] = useState<Order | null>(null); // Edit modal
  const [deliverTarget, setDeliverTarget] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  // Any filter change goes back to page 1 (page 3 of a smaller result would be empty).
  const patchFilters = (patch: Partial<OrderFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: 1 }));
  const clearFilters = () =>
    setFilters((f) => ({ page: 1, limit: f.limit, search: "" }));

  // ── Queries ───────────────────────────────────────────────────────────────────────────────────
  const {
    data: list,
    isLoading,
    refetch,
  } = useQuery<OrderListResponse>({
    queryKey: [...DELIVERY_KEYS.orders, filters],
    queryFn: () => getDeliveryOrdersApi(filters).then((r) => r.data),
    placeholderData: keepPreviousData, // keep the old rows while the next page loads
    staleTime: 1000 * 30,
  });

  const { data: stats, refetch: refetchStats } = useQuery<OrderStats>({
    queryKey: DELIVERY_KEYS.stats,
    queryFn: () => getDeliveryStatsApi().then((r) => r.data),
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60, // "late" depends on the clock, so refresh the cards every minute
  });

  // Delivery boys for the filter + assign dropdowns
  const { data: options, isLoading: boysLoading } = useQuery<DeliveryOptions>({
    queryKey: [...DELIVERY_KEYS.options, "none"],
    queryFn: () => getDeliveryOptionsApi().then((r) => r.data),
    staleTime: 1000 * 60 * 5,
  });
  const boys = options?.boys ?? [];
  const { data: routes = [], isLoading: routesLoading } = useRoutes();

  // ── Mutations ─────────────────────────────────────────────────────────────────────────────────
  const fail = (title: string, fallback: string) => (err: unknown) =>
    errorNotification(title, apiErrorMessage(err, fallback));

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: OrderPayload }) =>
      (id
        ? updateDeliveryOrderApi(id, payload)
        : createDeliveryOrderApi(payload)
      ).then((r) => r.data as Order),
    onSuccess: (saved, { id }) => {
      successNotification(
        id ? "Order Updated" : "Order Created",
        `${saved.orderNo} for ${saved.customer.name} · ${dayLabel(saved.deliveryDate)}`
      );
      refreshDelivery(queryClient);
      setCreateOpen(false);
      setEditOrder(null);

      // A new order for tomorrow would vanish from a "Today" list - looks like it wasn't saved.
      // So if the list's dates can't show it, jump to its day.
      const outside =
        (filters.dateFrom && saved.deliveryDate < filters.dateFrom) ||
        (filters.dateTo && saved.deliveryDate > filters.dateTo) ||
        filters.needsAction ||
        (filters.routeId && !saved.routes.some((r) => r.id === filters.routeId));
      if (outside) {
        setFilters((f) => ({
          page: 1,
          limit: f.limit,
          search: "",
          dateFrom: saved.deliveryDate,
          dateTo: saved.deliveryDate,
        }));
      }
    },
    onError: fail("Could not save the order", "Please check the form and try again"),
  });

  const assignMutation = useMutation({
    mutationFn: ({ order, boyId }: { order: Order; boyId: string | null }) =>
      assignDeliveryOrderApi(order.id, boyId).then((r) => r.data as Order),
    onMutate: ({ order }) => setAssigningId(order.id),
    onSuccess: (saved) => {
      successNotification(
        saved.assignedTo ? "Delivery Boy Assigned" : "Delivery Boy Removed",
        saved.assignedTo
          ? `${saved.orderNo} will be delivered by ${saved.assignedTo.name}`
          : `${saved.orderNo} has no delivery boy now`
      );
      refreshDelivery(queryClient);
    },
    onError: fail("Could not assign", "Please try again"),
    onSettled: () => setAssigningId(null),
  });

  const deliverMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: DeliverOrderPayload }) =>
      deliverDeliveryOrderApi(id, payload).then((r) => r.data as Order),
    onSuccess: (saved) => {
      successNotification(
        "Delivered & Billed",
        saved.bill
          ? `${saved.bill.invoiceNo} · ${formatINR(saved.bill.amount)} added to ${saved.customer.name}'s account`
          : `${saved.orderNo} marked delivered`
      );
      setDeliverTarget(null);
      refreshAfterBilling(queryClient); // stock, bills and balances changed
    },
    onError: fail("Could not complete the delivery", "Please try again"),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      cancelDeliveryOrderApi(id, { reason }).then((r) => r.data as Order),
    onSuccess: (saved) => {
      successNotification("Order Cancelled", `${saved.orderNo} was cancelled`);
      setCancelTarget(null);
      refreshDelivery(queryClient);
    },
    onError: fail("Could not cancel the order", "Please try again"),
  });

  // ── Handlers ──────────────────────────────────────────────────────────────────────────────────
  // Clicking a card = "show me exactly these orders".
  const handleStat = (key: StatKey) => {
    const today = todayIST();
    const base = {
      search: "",
      routeId: undefined,
      assignedToId: undefined,
      unassigned: undefined,
      needsAction: undefined,
      page: 1,
    };
    if (key === "today")
      setFilters((f) => ({ ...f, ...base, status: undefined, dateFrom: today, dateTo: today }));
    else if (key === "delivered")
      setFilters((f) => ({ ...f, ...base, status: "DELIVERED", dateFrom: today, dateTo: today }));
    else if (key === "overdue")
      setFilters((f) => ({
        ...f,
        ...base,
        status: "PENDING",
        needsAction: true,
        dateFrom: undefined,
        dateTo: undefined,
      }));
    else
      setFilters((f) => ({
        ...f,
        ...base,
        status: "PENDING",
        unassigned: true,
        dateFrom: today,
        dateTo: today,
      }));
  };

  const closeForm = () => {
    setCreateOpen(false);
    setEditOrder(null);
  };

  const hasFilters = !!(
    filters.search ||
    filters.routeId ||
    filters.status ||
    filters.assignedToId ||
    filters.unassigned ||
    filters.needsAction ||
    filters.dateFrom ||
    filters.dateTo
  );
  const setStatus = (status?: OrderStatus) => patchFilters({ status });

  // ── Render ────────────────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <Deliveryheader
        stats={stats}
        onCreate={tab === "orders" ? () => setCreateOpen(true) : undefined}
        boysCount={boysLoading ? undefined : boys.length}
        onManageBoys={() => setBoysOpen(true)}
      />

      <CustomTabs items={TABS} activeKey={tab} onChange={setTab} className="w-full sm:max-w-sm" />

      {tab === "routes" ? (
        <Routeplanner
          boys={boys}
          boysLoading={boysLoading}
          canAddBoys={canAddBoys}
          onDeleted={(id) => {
            if (id === filters.routeId) patchFilters({ routeId: undefined });
          }}
        />
      ) : (
        <>
          <Orderstatcards stats={stats} onSelect={handleStat} />

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Orderstatustabs
              active={filters.status}
              counts={list?.counts ?? EMPTY_COUNTS}
              onChange={setStatus}
              onRefresh={() => {
                refetch();
                refetchStats();
              }}
            />

            <Orderfilterbar
              filters={filters}
              boys={boys}
              boysLoading={boysLoading}
              routes={routes}
              routesLoading={routesLoading}
              onChange={patchFilters}
              onClear={clearFilters}
            />

            <Ordertable
              orders={list?.data ?? []}
              loading={isLoading}
              boys={boys}
              page={filters.page}
              pageSize={filters.limit}
              total={list?.pagination.total ?? 0}
              assigningId={assigningId}
              hasFilters={hasFilters}
              onPageChange={(page, limit) => setFilters((f) => ({ ...f, page, limit }))}
              onEdit={setEditOrder}
              onCancel={setCancelTarget}
              onDeliver={setDeliverTarget}
              onAssign={(order, boyId) => assignMutation.mutate({ order, boyId })}
              onCreate={() => setCreateOpen(true)}
              onClearFilters={clearFilters}
            />
          </div>
        </>
      )}

      {/* Mounted only while open, so every open starts with a clean form. */}
      {(createOpen || editOrder) && (
        <Createordermodal
          open
          order={editOrder}
          saving={saveMutation.isPending}
          onClose={() => {
            setNewBoyId(null);
            closeForm();
          }}
          onSave={(payload) => saveMutation.mutate({ id: editOrder?.id, payload })}
          onAddBoy={canAddBoys ? () => setAddBoyOpen(true) : undefined}
          newBoyId={newBoyId}
          covered={addBoyOpen}
        />
      )}

      <Deliveryboysmodal
        open={boysOpen}
        onClose={() => setBoysOpen(false)}
        boys={boys}
        loading={boysLoading}
        canAdd={canAddBoys}
        canManage={canManageUsers}
        onAdd={() => setAddBoyOpen(true)}
      />

      {/* Rendered after the other modals so it opens on top of them. */}
      <Adddeliveryboymodal
        open={addBoyOpen}
        onClose={() => setAddBoyOpen(false)}
        onCreated={(id) => {
          if (createOpen || editOrder) setNewBoyId(id);
        }}
      />

      {deliverTarget && (
        <Deliverordermodal
          order={deliverTarget}
          saving={deliverMutation.isPending}
          onClose={() => setDeliverTarget(null)}
          onConfirm={(payload) =>
            deliverMutation.mutate({ id: deliverTarget.id, payload })
          }
        />
      )}

      {cancelTarget && (
        <Cancelordermodal
          order={cancelTarget}
          saving={cancelMutation.isPending}
          onClose={() => setCancelTarget(null)}
          onConfirm={(reason) => cancelMutation.mutate({ id: cancelTarget.id, reason })}
        />
      )}
    </div>
  );
};

export default DeliveryPage;
