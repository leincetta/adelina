import { z } from "zod";

export const cartItemSchema = z.object({
  pintDropId: z.string().trim().min(1),
  quantity: z.coerce.number().int().positive().max(20, "Max 20 — email us for more"),
});

// Pickup only for now — no delivery/address collection. Revisit if that changes.
export const checkoutSchema = z.object({
  items: z
    .array(cartItemSchema)
    .min(1, "Your cart is empty")
    // Keeps the compact metadata blob well under Stripe's 500-char/value limit
    // regardless of flavor-name length — see app/api/checkout/route.ts.
    .max(8, "Too many flavors in one order — please check out in two orders"),
  pickupWindow: z.string().trim().min(1, "Choose a pickup window"),
});

export type CartItemInput = z.infer<typeof cartItemSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutFieldErrors = Partial<Record<keyof CheckoutInput, string[]>>;
