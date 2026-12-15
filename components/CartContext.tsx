"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { CartItem, PintDrop } from "@/lib/types";
import { ecommerce, track } from "@/lib/analytics";

const STORAGE_KEY = "adelina-pint-cart";

interface CartContextValue {
  items: CartItem[];
  addItem: (drop: PintDrop, heroImageUrl: string | undefined, quantity: number) => void;
  updateQuantity: (pintDropId: string, quantity: number) => void;
  removeItem: (pintDropId: string) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load any cart left over from a previous visit. Runs once, after mount,
  // so server-rendered markup never has to guess what's in localStorage.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // Corrupt or inaccessible storage — start with an empty cart.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage unavailable (private browsing, etc.) — cart just won't persist.
    }
  }, [items, hydrated]);

  function addItem(drop: PintDrop, heroImageUrl: string | undefined, quantity: number) {
    track("add_to_cart", ecommerce([{ item_id: drop.notionPageId, item_name: drop.flavorName, price: drop.price, quantity }]));
    setItems((prev) => {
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
          pickupWindows: drop.pickupWindows,
          deliveryAvailable: drop.deliveryAvailable,
          heroImageUrl,
        },
      ];
    });
  }

  function updateQuantity(pintDropId: string, quantity: number) {
    setItems((prev) =>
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
    setItems((prev) => prev.filter((item) => item.pintDropId !== pintDropId));
  }

  function clearCart() {
    setItems([]);
  }

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, updateQuantity, removeItem, clearCart, totalCount, subtotal }}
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
