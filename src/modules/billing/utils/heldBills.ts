import {
  addCartItemApi,
  clearCartApi,
  getCartApi,
  updateCartSettingsApi,
} from "../api/billing.api";
import type { HeldBill, HeldBillItem } from "../store/heldBills.store";

/** The parts of `GET /billing/cart` that holding and resuming use. */
export interface ServerCartItem {
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  quantity: number | string;
  unitPrice: number | string;
  isCustomPrice?: boolean;
}

export interface ServerCartCustomer {
  id: string;
  name: string;
  phone?: string | null;
  customerCode?: string | null;
  outstandingBalance?: number | string | null;
}

export interface ServerCart {
  items?: ServerCartItem[];
  itemCount?: number;
  customer?: ServerCartCustomer | null;
}

export interface RestoreResult {
  /** The cart as the server holds it once the bill is back. */
  cart: ServerCart;
  /** Items the server refused (out of stock, product made inactive, ...). */
  failed: { name: string; reason: string }[];
  /** Items whose default rate changed while the bill was held. */
  repriced: { name: string; from: number; to: number }[];
}

/** The API's message for a failed request (Nest sends a string or a list). */
export const apiErrorMessage = (err: unknown, fallback: string) => {
  const e = err as { response?: { data?: { message?: unknown } }; message?: unknown } | null;
  const message = e?.response?.data?.message ?? e?.message ?? fallback;
  return Array.isArray(message) ? message.join(" ") : String(message);
};

/** Snapshot of the server cart's items, keeping typed rates. */
export const toHeldItems = (items: ServerCartItem[]): HeldBillItem[] =>
  items.map((item) => ({
    productId: item.productId,
    productName: item.productName,
    sku: item.sku,
    unit: item.unit,
    quantity: Number(item.quantity) || 0,
    unitPrice: Number(item.unitPrice) || 0,
    isCustomPrice: Boolean(item.isCustomPrice),
  }));

/**
 * Rebuild a held bill in the server cart: empty it, put the customer and
 * settings back first (so the server prices items for that customer), then
 * add each item. Items are added one at a time so one refusal doesn't stop
 * the rest. Throws only when the cart itself can't be cleared or set up.
 */
export const restoreHeldBill = async (bill: HeldBill): Promise<RestoreResult> => {
  await clearCartApi();
  await updateCartSettingsApi({
    customerId: bill.settings.customerId,
    invoiceType: bill.settings.invoiceType,
    walkInName: bill.settings.walkInName,
    walkInPhone: bill.settings.walkInPhone,
    gstEnabled: bill.settings.gstEnabled,
    gstRate: bill.settings.gstRate,
    discount: bill.settings.discount,
  });

  const failed: RestoreResult["failed"] = [];
  for (const item of bill.items) {
    try {
      await addCartItemApi({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.isCustomPrice ? item.unitPrice : undefined,
      });
    } catch (err) {
      failed.push({ name: item.productName, reason: apiErrorMessage(err, "Could not add") });
    }
  }

  const cart = (await getCartApi()).data as ServerCart;
  const repriced: RestoreResult["repriced"] = [];
  for (const item of bill.items) {
    if (item.isCustomPrice) continue;
    const now = (cart?.items ?? []).find((c) => c.productId === item.productId);
    if (now && Math.abs(Number(now.unitPrice) - item.unitPrice) > 0.001) {
      repriced.push({ name: item.productName, from: item.unitPrice, to: Number(now.unitPrice) });
    }
  }

  return { cart, failed, repriced };
};
