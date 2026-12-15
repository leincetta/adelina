/**
 * Google Analytics events for the moments that matter: someone asks about an
 * event, adds pints, starts checkout, pays. Uses GA4's recommended event
 * names, so they show up in the standard reports and can be marked as key
 * events. Does nothing where GA isn't loaded (development, previews).
 */

type Gtag = (command: "event", name: string, params?: Record<string, unknown>) => void;

export interface TrackedItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
}

export function track(name: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  (window as unknown as { gtag?: Gtag }).gtag?.("event", name, params);
}

/** A cart's lines as GA4 items, with the total. */
export function ecommerce(items: TrackedItem[]) {
  return {
    currency: "USD",
    value: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    items,
  };
}
