"use client";

import { useState } from "react";
import { MediaFrame } from "./MediaFrame";
import { FloatingCutout } from "./mood/FloatingCutout";
import { useCart } from "./CartContext";
import { gelatoColor } from "@/lib/flavor-tone";
import type { Flavor, PintDrop } from "@/lib/types";

interface PintDropCardProps {
  drop: PintDrop;
  flavor?: Flavor;
  /** Pint photo: the flavor's own, or the one on the Figma Assets page. */
  imageUrl?: string;
  /**
   * The flavor's own cut-out (the gelato in its bowl), shown on a circle of
   * its color when there's no pint photo. Served gelato is heavy, so it
   * settles on the circle's base.
   */
  cutoutUrl?: string;
  /** A slight tilt on the photo only, like a print; the price and the button stay straight. */
  tilt?: number;
}

export function PintDropCard({
  drop,
  flavor,
  imageUrl = flavor?.heroImageUrl,
  cutoutUrl,
  tilt = 0,
}: PintDropCardProps) {
  const { addItem, items } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const soldOut = drop.quantityAvailable <= 0;
  const slug = drop.flavorName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const alreadyInCart = items.find((item) => item.pintDropId === drop.notionPageId)?.quantity ?? 0;
  const remaining = Math.max(0, drop.quantityAvailable - alreadyInCart);

  function handleAdd() {
    addItem(drop, imageUrl ?? cutoutUrl, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
  }

  return (
    <div>
      {!imageUrl && cutoutUrl ? (
        // Room under and around the circle for the bowl, which rests on its base and spills a little past it.
        <div role="img" aria-label={drop.flavorName} className="px-[8%] pb-[8%] pt-[4%]">
          <FloatingCutout
            src={cutoutUrl}
            color={gelatoColor(flavor?.slug ?? slug)}
            float
            imgStyle={{ left: "6%", bottom: "-7%", width: "88%", height: "88%", objectPosition: "bottom" }}
          />
        </div>
      ) : (
        <div style={{ rotate: `${tilt}deg` }}>
          <MediaFrame
            src={imageUrl}
            alt={drop.flavorName}
            color={gelatoColor(flavor?.slug ?? slug)}
            className="aspect-[4/3] sm:aspect-[4/5]"
            sizes="(min-width: 640px) 50vw, 100vw"
          />
        </div>
      )}

      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-small tracking-[0.02em] text-content">{drop.flavorName}</p>
          <p className="mt-1 text-small uppercase text-content-dim">${drop.price.toFixed(2)} / pint</p>
        </div>
        <span className="mt-0.5 shrink-0 text-small uppercase tracking-[0.02em] text-content-dim/70">
          {soldOut ? "Sold out" : `${drop.quantityAvailable} left`}
        </span>
      </div>

      {!soldOut && (
        <div className="mt-5 flex items-center gap-4">
          <div className="flex items-center gap-3">
            <label className="text-small uppercase tracking-[0.02em] text-content-dim">Qty</label>
            <input
              type="number"
              min={1}
              max={Math.max(1, remaining)}
              value={quantity}
              disabled={remaining <= 0}
              onChange={(e) =>
                setQuantity(Math.max(1, Math.min(Math.max(1, remaining), Number(e.target.value) || 1)))
              }
              className="w-16 bg-transparent border-b border-content/25 py-1 text-content focus:outline-none focus:border-content [color-scheme:light] disabled:opacity-40"
            />
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={remaining <= 0}
            className="flex-1 text-small uppercase tracking-[0.02em] bg-content text-surface px-6 py-3 hover:opacity-80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {remaining <= 0 ? "In cart" : justAdded ? "Added" : "Add to cart"}
          </button>
        </div>
      )}
    </div>
  );
}
