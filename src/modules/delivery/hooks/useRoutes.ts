import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorNotification, successNotification } from "../../../components/common/Notification";
import { apiErrorMessage, refreshDelivery } from "../api/Delivery.api";
import { createRouteApi, deleteRouteApi, getRoutesApi, updateRouteApi } from "../api/Routes.api";
import type { DeliveryRoute, RoutePayload, SavedRoute } from "../types/Routes";

const ROUTES_KEY = ["delivery-routes"] as const;

/** All routes, oldest first. A customer's first route is their usual one. */
export const useRoutes = () =>
  useQuery({ queryKey: ROUTES_KEY, queryFn: getRoutesApi, staleTime: 1000 * 30 });

export const customerRoutes = (routes: DeliveryRoute[], customerId: string) =>
  routes.filter((r) => r.stops.some((s) => s.id === customerId));

const savedMessage = ({ name, assignedTo, ordersMoved: n }: SavedRoute) => {
  const orders = `${n} pending ${n === 1 ? "order" : "orders"}`;
  if (!assignedTo)
    return `${name} has no delivery boy yet${n ? ` · ${orders} un-assigned` : ""}`;
  return `${name} is assigned to ${assignedTo.name}${n ? ` · ${orders} given to them` : ""}`;
};

/** Leave out `id` to create a route. */
export const useSaveRoute = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; data: Partial<RoutePayload> } | { id?: undefined; data: RoutePayload }) =>
      v.id === undefined ? createRouteApi(v.data) : updateRouteApi(v.id, v.data),
    onSuccess: (saved, { id }) => {
      // Shown at once, so an order form can use a route it has just created
      qc.setQueryData<DeliveryRoute[]>(ROUTES_KEY, (old = []) =>
        id ? old.map((r) => (r.id === id ? saved : r)) : [...old, saved],
      );
      qc.invalidateQueries({ queryKey: ROUTES_KEY });
      refreshDelivery(qc); // orders show their route, and may have a new delivery boy
      successNotification(id ? "Route Updated" : "Route Created", savedMessage(saved));
    },
    onError: (err) =>
      errorNotification("Could not save the route", apiErrorMessage(err, "Please try again")),
  });
};

export const useDeleteRoute = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (route: DeliveryRoute) => deleteRouteApi(route.id),
    onSuccess: (_, route) => {
      successNotification("Route Deleted", `${route.name} was removed`);
      qc.invalidateQueries({ queryKey: ROUTES_KEY });
      refreshDelivery(qc);
    },
    onError: (err) =>
      errorNotification("Could not delete the route", apiErrorMessage(err, "Please try again")),
  });
};
