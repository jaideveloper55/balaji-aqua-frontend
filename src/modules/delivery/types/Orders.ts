export type OrderStatus = "PENDING" | "DELIVERED" | "CANCELLED";

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  unitPrice?: number; // the customer's rate when the order was booked
  lineTotal?: number;
}

export interface OrderCustomer {
  id: string;
  name: string;
  phone: string;
  area: string;
}

export interface OrderAssignee {
  id: string;
  name: string;
}

/** A route the order is on. */
export interface OrderRoute {
  id: string;
  name: string;
  stop: number; // 1 = visited first, 0 = the customer isn't a regular stop on it
  stopCount: number;
}

/** Present only after the delivery boy has billed the order on his phone. */
export interface OrderBill {
  id: string;
  invoiceNo: string;
  amount: number; // rupees
  balanceDue?: number; // still unpaid on this bill
}

export interface Order {
  id: string;
  orderNo: string; // "ORD-0007"
  status: OrderStatus;
  customerId: string;
  customer: OrderCustomer;
  assignedTo: OrderAssignee | null; // null = nobody assigned yet
  takenBy?: { id: string; name: string }; // staff member who booked it
  source?: "APP" | "WEB"; // where it was booked
  routes: OrderRoute[]; // the one picked for this order, or else the customer's routes
  deliveryDate: string; // "YYYY-MM-DD"
  slot: string | null; // "10 AM–12 PM" (ready to show) or null = any time
  slotFrom: string | null; // "10:00"
  slotTo: string | null; // "12:00"
  note: string | null;
  items: OrderItem[];
  itemsSummary: string; // "10 × 20L Water Can +1 more" (ready to show)
  cancelReason: string | null;
  /** The delivery boy went but could not deliver. The order is still pending. */
  failedAttempt: { reason: string; at: string } | null;
  deliveredAt: string | null;
  /** True while this pending order holds its units in stock (they are not "available" to others). */
  stockReserved?: boolean;
  bill: OrderBill | null;
  createdAt: string; // ISO date-time
  // Extra fields the API sends
  estimatedTotal?: number; // sum of booked prices
  isOverdue?: boolean;
  isLate?: boolean;
}

/** Numbers on the status tabs. */
export interface OrderCounts {
  all: number;
  PENDING: number;
  DELIVERED: number;
  CANCELLED: number;
}

/** The four cards on top of the page. */
export interface OrderStats {
  today: {
    total: number;
    pending: number;
    delivered: number;
    cancelled: number;
    late: number; // PENDING today and the time slot has already ended
    unassigned: number; // PENDING today and no delivery boy yet
  };
  overdue: number; // PENDING and the delivery day has passed
  unassignedOtherDays: number; // PENDING, no delivery boy, on any day but today
}

export interface DeliveryBoy {
  id: string;
  name: string;
  phone: string | null;
}

/** Everything the filter bar + tabs can change. Empty/undefined = "don't filter by this". */
export interface OrderFilters {
  search?: string;
  status?: OrderStatus;
  assignedToId?: string;
  unassigned?: boolean;
  routeId?: string;
  /** Only orders that need action now: overdue (earlier day) or late (today's slot has ended). */
  needsAction?: boolean;
  dateFrom?: string;
  dateTo?: string;
  page: number;
  limit: number;
}

// ─── The New / Edit order form ────────────────────────────────────────────────────────────────────

/** A customer as the order form's search list shows them. */
export interface PickerCustomer {
  id: string;
  name: string;
  phone: string;
  area?: string | null;
  outstandingBalance?: number | null; // rupees this customer still owes
  jarsHeld?: number | null; // returnable jars currently with the customer
}

/** A product as the form needs it. `unitPrice` is already THIS customer's rate. */
export interface OrderProductOption {
  id: string;
  name: string;
  unit: string;
  basePrice: number; // the normal price
  unitPrice: number; // what this customer pays (== basePrice unless they have a special rate)
  isSpecialRate: boolean;
  stock: number;
  isReturnable?: boolean;
}

/** Everything react-hook-form keeps while the modal is open. */
export interface OrderFormValues {
  customerId: string;
  customerSearch: string; // only feeds the search box, never saved
  deliveryDate: string; // "YYYY-MM-DD"
  slot: string; // "10:00-12:00" or "" = any time
  routeId: string; // "" = no route
  assignedToId: string; // "" = assign later
  note: string;
  productSearch: string; // only feeds the search box, never saved
  /** productId -> quantity as typed. Keys are prefixed "q_" (see qtyKey) so ids can never look like array indexes. */
  qty: Record<string, string>;
}

/** What the form hands over when you press Save - the same shape POST /orders and PATCH /orders/:id will take. */
export interface OrderPayload {
  customerId: string;
  items: { productId: string; quantity: number }[];
  deliveryDate: string;
  slotFrom: string | null;
  slotTo: string | null;
  routeId?: string | null; // null = no route; left out = the usual one, or unchanged when editing
  assignedToId: string | null; // null = nobody yet
  note: string | null;
}

// ─── API shapes ──────────────────────────────────────────────────────────────────────────────────

/** GET /delivery-orders */
export interface OrderListResponse {
  data: Order[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  counts: OrderCounts; // ignore the status filter, for the tabs
}

/** GET /delivery-orders/options */
export interface DeliveryOptions {
  boys: DeliveryBoy[];
  products: OrderProductOption[];
}

/** POST /delivery-orders/:id/deliver. Leave `items` out to bill exactly what was ordered. */
export interface DeliverOrderPayload {
  items?: { productId: string; quantity: number }[];
  gstEnabled?: boolean;
}

export interface CancelOrderPayload {
  reason: string;
}

/** What the backend sends when a request fails (via the axios interceptor). */
export interface ApiError {
  message?: string | string[];
  statusCode?: number;
}
