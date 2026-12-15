"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { cartStore } from "@/lib/cart-store";
import type { CartItem, PintDrop } from "@/lib/types";
import { ecommerce, track } from "@/lib/analytics";

interface CartContextValue {
  items: CartItem[];
  addItem: (drop: PintDrop, heroImageUrl: string | undefined, quantity: number) => void;
  updateQuantity: (pintDropId: string, quantity: number) => void;
  removeItem: (pintDropId: string) => void;
  totalCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * `drops` are the live listings the page just read from Notion. A cart saved
 * days ago is checked against them on every render: drops that are gone or
 * sold out fall out, and price and stock come from Notion, not from storage.
 */
export function CartProvider({ drops, children }: { drops: PintDrop[]; children: React.ReactNode }) {
  const stored = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot
  );

  const items: CartItem[] = [];
  for (const item of stored) {
    const drop = drops.find((d) => d.notionPageId === item.pintDropId);
    if (!drop || drop.quantityAvailable <= 0) continue;
    items.push({
      ...item,
      flavorName: drop.flavorName,
      price: drop.price,
      quantityAvailable: drop.quantityAvailable,
      quantity: Math.min(item.quantity, drop.quantityAvailable),
    });
  }

  function addItem(drop: PintDrop, heroImageUrl: string | undefined, quantity: number) {
    track("add_to_cart", ecommerce([{ item_id: drop.notionPageId, item_name: drop.flavorName, price: drop.price, quantity }]));
    cartStore.update((prev) => {
      const cap = drop.quantityAvailable;
      const existing = prev.find((item) => item.pintDropId === drop.notionPageId);
      if (existing) {
        return prev.map((item) =>
          item.pintDropId === drop.notionPageId
            ? { ...item, quantity: Math.min(cap, item.quantity + quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          pintDropId: drop.notionPageId,
          flavorName: drop.flavorName,
          price: drop.price,
          quantity: Math.min(cap, quantity),
          quantityAvailable: cap,
          heroImageUrl,
        },
      ];
    });
  }

  function updateQuantity(pintDropId: string, quantity: number) {
    cartStore.update((prev) =>
      quantity <= 0
        ? prev.filter((item) => item.pintDropId !== pintDropId)
        : prev.map((item) =>
            item.pintDropId === pintDropId
              ? { ...item, quantity: Math.min(item.quantityAvailable, quantity) }
              : item
          )
    );
  }

  function removeItem(pintDropId: string) {
    cartStore.update((prev) => prev.filter((item) => item.pintDropId !== pintDropId));
  }

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, updateQuantity, removeItem, totalCount, subtotal }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}

/** Empties the saved cart, e.g. on the order-confirmed page. */
export function ClearCartOnMount() {
  // Writes to localStorage (outside React) and sets no React state.
  useEffect(() => cartStore.clear(), []);
  return null;
}
