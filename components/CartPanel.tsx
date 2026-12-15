"use client";

import { useEffect, useState } from "react";
import { MediaFrame } from "./MediaFrame";
import { useCart } from "./CartContext";
import { toneForFlavor } from "@/lib/flavor-tone";
import { ecommerce, track } from "@/lib/analytics";

function intersectWindows(windowLists: string[][]): string[] {
  if (windowLists.length === 0) return [];
  return windowLists.reduce((common, list) => common.filter((w) => list.includes(w)));
}

export function CartPanel() {
  const { items, updateQuantity, removeItem, totalCount, subtotal } = useCart();
  const [open, setOpen] = useState(false);
  const [pickupWindow, setPickupWindow] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const commonPickupWindows = intersectWindows(items.map((item) => item.pickupWindows));

  // Keep the selected window valid as the cart itself changes (e.g. adding a
  // flavor whose windows don't overlap with what's already in the cart).
  useEffect(() => {
    if (!commonPickupWindows.includes(pickupWindow)) {
      setPickupWindow(commonPickupWindows[0] ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, commonPickupWindows.join("|")]);

  if (totalCount === 0 && !open) return null;

  const canCheckout = items.length > 0 && commonPickupWindows.length > 0 && Boolean(pickupWindow);

  async function handleCheckout() {
    setError(null);
    setStatus("submitting");

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({ pintDropId: item.pintDropId, quantity: item.quantity })),
          pickupWindow,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }

      track(
        "begin_checkout",
        ecommerce(items.map((i) => ({ item_id: i.pintDropId, item_name: i.flavorName, price: i.price, quantity: i.quantity })))
      );
      window.location.href = json.url;
    } catch {
      setError("Something went wrong. Please try again.");
      setStatus("error");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-5 z-50 text-small uppercase tracking-[0.02em] bg-content text-surface px-6 py-4 hover:opacity-80 transition-colors"
      >
        Cart ({totalCount})
      </button>

      <div
        className={`fixed inset-0 z-[60] transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <button
          type="button"
          aria-label="Close cart"
          onClick={() => setOpen(false)}
          className="absolute inset-0 bg-surface/80"
        />

        <div
          className={`absolute inset-y-0 right-0 w-full max-w-sm bg-surface border-l border-content/10 overflow-y-auto transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="p-6">
            <div className="flex items-center justify-between">
              <p className="text-small uppercase tracking-[0.02em] text-content-dim">Your cart</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close cart"
                className="text-content-dim hover:text-content text-body leading-none"
              >
                &times;
              </button>
            </div>

            {items.length === 0 ? (
              <p className="mt-8 text-small text-content-dim">Nothing in your cart yet.</p>
            ) : (
              <>
                <div className="mt-6 space-y-5">
                  {items.map((item) => (
                    <div key={item.pintDropId} className="flex gap-3">
                      <MediaFrame
                        src={item.heroImageUrl}
                        alt={item.flavorName}
                        tone={toneForFlavor(item.flavorName)}
                        className="w-16 h-16 shrink-0"
                        sizes="64px"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-small uppercase tracking-[0.02em] text-content truncate">
                          {item.flavorName}
                        </p>
                        <p className="mt-1 text-small uppercase text-content-dim">${item.price.toFixed(2)} each</p>
                        <div className="mt-2 flex items-center gap-3">
                          <input
                            type="number"
                            min={1}
                            max={item.quantityAvailable}
                            value={item.quantity}
                            onChange={(e) =>
                              updateQuantity(item.pintDropId, Number(e.target.value) || 1)
                            }
                            className="w-14 bg-transparent border-b border-content/25 py-1 text-small text-content focus:outline-none focus:border-content [color-scheme:light]"
                          />
                          <button
                            type="button"
                            onClick={() => removeItem(item.pintDropId)}
                            className="text-small tracking-[0.02em] text-content-dim hover:opacity-60 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 pt-6 border-t border-content/10">
                  {commonPickupWindows.length > 0 ? (
                    <fieldset>
                      <legend className="text-small uppercase tracking-[0.02em] text-content-dim">
                        Pickup window
                      </legend>
                      <div className="mt-2 space-y-2">
                        {commonPickupWindows.map((window) => (
                          <label
                            key={window}
                            className="flex items-center gap-2 text-small cursor-pointer"
                          >
                            <input
                              type="radio"
                              name="cart-window"
                              checked={pickupWindow === window}
                              onChange={() => setPickupWindow(window)}
                              className="accent-cherry"
                            />
                            {window}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ) : (
                    <p className="text-small uppercase text-cherry">
                      These flavors don&apos;t share a pickup window — remove one to
                      continue, or check out separately.
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-6 border-t border-content/10 flex justify-between text-small text-content">
                  <span>Total</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>

                {error && (
                  <p className="mt-4 text-small uppercase text-cherry" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={!canCheckout || status === "submitting"}
                  className="mt-6 w-full text-small uppercase tracking-[0.02em] bg-content text-surface px-6 py-4 hover:opacity-80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {status === "submitting" ? "Starting checkout…" : "Checkout"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
