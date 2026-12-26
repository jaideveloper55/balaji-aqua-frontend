import authAxios from "../../../lib/axios";
import type { DeliveryRoute, RoutePayload, RouteStop, SavedRoute } from "../types/Routes";

export const getRoutesApi = () =>
  authAxios.get<DeliveryRoute[]>("/delivery-routes").then((r) => r.data);

/** Every active customer with their area, for the route form. */
export const getRouteCustomersApi = () =>
  authAxios.get<RouteStop[]>("/delivery-routes/customers").then((r) => r.data);

export const createRouteApi = (data: RoutePayload) =>
  authAxios.post<SavedRoute>("/delivery-routes", data).then((r) => r.data);

/** Fields left out stay as they are. */
export const updateRouteApi = (id: string, data: Partial<RoutePayload>) =>
  authAxios.patch<SavedRoute>(`/delivery-routes/${id}`, data).then((r) => r.data);

export const deleteRouteApi = (id: string) => authAxios.delete(`/delivery-routes/${id}`);
