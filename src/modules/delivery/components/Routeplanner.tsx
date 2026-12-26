import { useState } from "react";
import { Button, Skeleton } from "antd";
import { HiOutlineLocationMarker, HiOutlinePlus, HiOutlineTrash } from "react-icons/hi";
import CustomEmpty from "../../../components/common/CustomEmpty";
import { useDeleteRoute, useRoutes, useSaveRoute } from "../hooks/useRoutes";
import type { DeliveryBoy } from "../types/Orders";
import type { DeliveryRoute, RoutePayload } from "../types/Routes";
import Adddeliveryboymodal from "./Adddeliveryboymodal";
import Confirmmodal from "./Confirmmodal";
import Routecard from "./Routecard";
import Routeformmodal from "./Routeformmodal";

interface Props {
  boys: DeliveryBoy[];
  boysLoading: boolean;
  canAddBoys: boolean;
  onDeleted: (routeId: string) => void;
}

/** The Route Planning tab: every route, plus the form to add or edit one. */
const Routeplanner = ({ boys, boysLoading, canAddBoys, onDeleted }: Props) => {
  const { data: routes = [], isLoading, isError, refetch } = useRoutes();
  const saveRoute = useSaveRoute();
  const assignBoy = useSaveRoute(); // on its own, so a card's spinner and the form's don't mix
  const deleteRoute = useDeleteRoute();

  const [form, setForm] = useState<{ route?: DeliveryRoute }>(); // undefined = closed
  const [deleting, setDeleting] = useState<DeliveryRoute>();
  const [addBoyOpen, setAddBoyOpen] = useState(false);
  const [newBoyId, setNewBoyId] = useState<string | null>(null);

  const closeForm = () => {
    setForm(undefined);
    setNewBoyId(null);
  };

  const save = (data: RoutePayload) =>
    saveRoute.mutate({ id: form?.route?.id, data }, { onSuccess: closeForm });

  const unassigned = routes.filter((r) => !r.assignedTo).length;

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <Skeleton active avatar paragraph={{ rows: 4 }} />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-600 shadow-sm">
          <p className="mb-3">Couldn't load the routes.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      ) : routes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <CustomEmpty
            icon={<HiOutlineLocationMarker size={26} />}
            title="No routes yet"
            description="Group customers who are near each other, then give the whole route to one delivery boy."
            actionLabel="New Route"
            actionIcon={<HiOutlinePlus size={16} />}
            onAction={() => setForm({})}
          />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              <b className="text-slate-900">{routes.length}</b>{" "}
              {routes.length === 1 ? "route" : "routes"}
              {unassigned > 0 && (
                <span className="font-semibold text-amber-700">
                  {" "}
                  · {unassigned} without a delivery boy
                </span>
              )}
            </p>
            <Button
              type="primary"
              size="large"
              icon={<HiOutlinePlus size={16} />}
              onClick={() => setForm({})}
              className="!rounded-xl !font-semibold"
            >
              New Route
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {routes.map((r) => (
              <Routecard
                key={r.id}
                route={r}
                boys={boys}
                assigning={assignBoy.isPending && assignBoy.variables.id === r.id}
                onAssign={(assignedToId) => assignBoy.mutate({ id: r.id, data: { assignedToId } })}
                onEdit={() => setForm({ route: r })}
                onDelete={() => setDeleting(r)}
              />
            ))}
          </div>
        </>
      )}

      {form && (
        <Routeformmodal
          route={form.route}
          otherRoutes={routes.filter((r) => r.id !== form.route?.id)}
          boys={boys}
          boysLoading={boysLoading}
          saving={saveRoute.isPending}
          onClose={closeForm}
          onSave={save}
          onAddBoy={canAddBoys ? () => setAddBoyOpen(true) : undefined}
          newBoyId={newBoyId}
          covered={addBoyOpen}
        />
      )}

      {deleting && (
        <Confirmmodal
          title={`Delete ${deleting.name}?`}
          message="Only the route is removed. Its customers and orders stay."
          icon={<HiOutlineTrash className="h-5 w-5" />}
          confirmLabel="Delete route"
          cancelLabel="Keep it"
          loading={deleteRoute.isPending}
          onClose={() => setDeleting(undefined)}
          onConfirm={() =>
            deleteRoute.mutate(deleting, {
              onSuccess: () => {
                onDeleted(deleting.id);
                setDeleting(undefined);
              },
            })
          }
        />
      )}

      {/* After the form, so it opens on top. */}
      <Adddeliveryboymodal
        open={addBoyOpen}
        onClose={() => setAddBoyOpen(false)}
        onCreated={setNewBoyId}
      />
    </div>
  );
};

export default Routeplanner;
