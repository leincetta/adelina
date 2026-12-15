"use client";

import { useEffect } from "react";
import { ecommerce, track, type TrackedItem } from "@/lib/analytics";

/** Sends GA4's purchase event once per order, even if the confirmation page is reloaded. */
export function TrackPurchase({ transactionId, items }: { transactionId: string; items: TrackedItem[] }) {
  useEffect(() => {
    const key = `adelina-tracked-${transactionId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // No storage: send it anyway; GA dedupes purchases by transaction_id.
    }
    track("purchase", { transaction_id: transactionId, ...ecommerce(items) });
  }, [transactionId, items]);
  return null;
}
