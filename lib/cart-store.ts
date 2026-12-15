import type { CartItem } from "./types";

/**
 * The cart lives in localStorage, outside React. Components read it with
 * useSyncExternalStore (see components/CartContext.tsx), so there is no
 * "load from storage in an effect, then setState" step: the server renders
 * an empty cart and the browser swaps in the stored one during hydration.
 */

const STORAGE_KEY = "adelina-pint-cart";
const EMPTY: CartItem[] = [];

const listeners = new Set<() => void>();
// useSyncExternalStore needs the same array back until the cart changes.
let cache: CartItem[] | null = null;

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    cache = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY;
  } catch {
    // Corrupt or inaccessible storage: start with an empty cart.
    cache = EMPTY;
  }
  return cache;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  // Another tab changed the cart.
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  cache = null;
  notify();
}

export const cartStore = {
  subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  },

  getSnapshot: read,

  getServerSnapshot(): CartItem[] {
    return EMPTY;
  },

  update(updater: (items: CartItem[]) => CartItem[]) {
    cache = updater(read());
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    } catch {
      // Storage unavailable (private browsing, etc.): the cart just won't persist.
    }
    notify();
  },

  clear() {
    cartStore.update(() => EMPTY);
  },
};
