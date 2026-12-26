import type { OrderAssignee } from "./Orders";

/** A customer on a route. The order of `stops` is the order of delivery. */
export interface RouteStop {
  id: string; // customer id
  name: string;
  phone: string;
  area: string;
}

export interface DeliveryRoute {
  id: string;
  name: string;
  assignedTo: OrderAssignee | null; // null = no delivery boy yet
  stops: RouteStop[];
}

/** What POST and PATCH /delivery-routes take. */
export interface RoutePayload {
  name: string;
  assignedToId: string | null;
  customerIds: string[]; // in delivery order
}

/** A route just saved, with how many pending orders changed delivery boy because of it. */
export interface SavedRoute extends DeliveryRoute {
  ordersMoved: number;
}

export interface RouteFormValues {
  name: string;
  assignedToId: string; // "" = assign later
  stops: RouteStop[];
}
