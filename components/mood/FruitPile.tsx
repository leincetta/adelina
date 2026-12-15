"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Matter from "matter-js";
import type { Asset } from "@/lib/figma-photos";

/**
 * The bottom of every page. Scroll all the way down and keep pushing: that
 * "hit" makes everything fall. The fruit floating on screen drops where it is,
 * and all the fruit from the Figma Assets page falls in from above, into a
 * pile at the bottom with real gravity. Every hit after that shakes the pile.
 *
 * Each piece collides on its real shape, a few circles that follow the object
 * (worked out by the Figma sync), so it lands and rests the way the real thing
 * would: a banana lies on its curve.
 * Fruit is drawn to the same real-world scale as everywhere else (see CM in
 * lib/figma-photos). "still" cut-outs (matcha) don't join from above: powder
 * doesn't roll. "many" cut-outs (a pistachio) come as a handful.
 *
 * The pile sits in front of backgrounds and photos but behind the page's text
 * and links: once it has dropped, globals.css lifts them in front ("pile-down"),
 * so they stay readable and clickable.
 */

type Cutout = Pick<Asset, "src" | "w" | "h" | "cm" | "tags" | "shape">;
type Piece = { body: Matter.Body; img: HTMLImageElement; w: number; h: number; off: { x: number; y: number } };

const HANDFUL = 4;
/** Ignore hits closer together than this, so one long trackpad swipe is one hit. */
const HIT_GAP = 450;
/** How things feel: heavy-ish, not bouncy, and they don't slide forever. */
const FEEL = { restitution: 0.08, friction: 0.7, frictionStatic: 1.2, frictionAir: 0.012, density: 0.002 };

/** Pixels per real centimeter: the same clamp(0.9rem, 2vw, 1.75rem) as CM. */
const cmPx = () => Math.min(28, Math.max(14.4, window.innerWidth * 0.02));

const TEXT = "a, button, h1, h2, h3, h4, p, li, label, input, textarea, select";

/** Does this element keep its children's z-index to itself (a stacking context)? */
function isLayer(el: HTMLElement) {
  const cs = getComputedStyle(el);
  return (cs.zIndex !== "auto" && cs.position !== "static") || cs.transform !== "none" || cs.opacity !== "1" || cs.isolation === "isolate" || cs.filter !== "none";
}

/**
 * Text inside a layer with its own z-index can't come in front of the pile on its own
 * (globals.css lifts loose text). Lift the outermost such layer instead, when it is
 * see-through, so its text and links sit in front of the fruit. Returns an undo.
 */
function liftTextLayers(): () => void {
  const main = document.querySelector("main");
  if (!main) return () => {};
  const lifted = new Map<HTMLElement, { z: string; pos: string }>();
  for (const text of main.querySelectorAll<HTMLElement>(TEXT)) {
    let outer: HTMLElement | null = null;
    for (let n = text.parentElement; n && n !== main; n = n.parentElement) if (isLayer(n)) outer = n;
    if (!outer || lifted.has(outer)) continue;
    const bg = getComputedStyle(outer).backgroundColor;
    if (bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") continue; // it would hide the fruit
    lifted.set(outer, { z: outer.style.zIndex, pos: outer.style.position });
    if (getComputedStyle(outer).position === "static") outer.style.position = "relative";
    outer.style.zIndex = "46";
  }
  return () => {
    for (const [el, { z, pos }] of lifted) {
      el.style.zIndex = z;
      el.style.position = pos;
    }
  };
}

const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

/** The total rotation of an element on screen, from its own and its parents' CSS transforms. */
function angleOf(el: Element, stop: Element) {
  let angle = 0;
  for (let node: Element | null = el; node && node !== stop; node = node.parentElement) {
    const t = getComputedStyle(node).transform;
    if (t && t !== "none") {
      const m = new DOMMatrixReadOnly(t);
      angle += Math.atan2(m.b, m.a);
    }
  }
  return angle;
}

export function FruitPile({ cutouts, floating }: { cutouts: Cutout[]; floating: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const el = box.current;
    if (!el || !cutouts.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const { Engine, Bodies, Body, Composite, Sleeping } = Matter;
    const bySrc = new Map(cutouts.map((c) => [c.src, c]));
    let engine: Matter.Engine | null = null;
    let walls: Matter.Body[] = [];
    let pieces: Piece[] = [];
    let hidden: HTMLElement[] = [];
    let frame = 0;
    let last = 0;
    let lastHit = 0;
    let unlift = () => {};

    const bounds = () => {
      const width = el.clientWidth;
      // The floor is the bottom edge of the browser window, wherever the page ends.
      const height = Math.min(el.clientHeight, window.innerHeight - el.getBoundingClientRect().top);
      const t = 400;
      return [
        Bodies.rectangle(width / 2, height + t / 2, width * 3, t, { isStatic: true, friction: 1 }), // the floor
        // Slippery side walls: nothing can stay propped up against them, it slides down and falls over.
        Bodies.rectangle(-t / 2, height / 2 - height, t, height * 4, { isStatic: true, friction: 0, frictionStatic: 0 }),
        Bodies.rectangle(width + t / 2, height / 2 - height, t, height * 4, { isStatic: true, friction: 0, frictionStatic: 0 }),
      ];
    };

    /** A body in the piece's real shape, with its image drawn on top of it. */
    const piece = (c: Cutout | undefined, src: string, w: number, h: number, x: number, y: number, angle: number): Piece => {
      let body: Matter.Body;
      let off = { x: 0, y: 0 };
      if (c?.shape?.length) {
        // Built in the image's own coordinates, so we know where the image's center sits
        // from the body's center of mass; then moved into place.
        const parts = c.shape.map(([u, v, r]) => Bodies.circle(u * w, v * h, r * w, { density: FEEL.density }));
        body = Body.create({ ...FEEL, parts });
        off = { x: w / 2 - body.position.x, y: h / 2 - body.position.y };
        Body.setPosition(body, { x, y });
      } else {
        body = Bodies.rectangle(x, y, w * 0.9, h * 0.9, { ...FEEL, chamfer: { radius: Math.min(w, h) * 0.3 } });
      }
      Body.setAngle(body, angle);

      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.draggable = false;
      img.className = "absolute left-0 top-0 max-w-none select-none will-change-transform";
      img.style.width = `${w}px`;
      img.style.height = `${h}px`;
      el.appendChild(img);
      return { body, img, w, h, off };
    };

    const draw = () => {
      for (const { body, img, w, h, off } of pieces) {
        const cos = Math.cos(body.angle);
        const sin = Math.sin(body.angle);
        const cx = body.position.x + off.x * cos - off.y * sin;
        const cy = body.position.y + off.x * sin + off.y * cos;
        img.style.transform = `translate(${cx - w / 2}px, ${cy - h / 2}px) rotate(${body.angle}rad)`;
      }
    };

    // Runs until everything has come to rest, then stops to save the battery.
    const loop = (time: number) => {
      if (!engine) return;
      const dt = Math.min(1000 / 30, last ? time - last : 1000 / 60);
      last = time;
      Engine.update(engine, dt);
      // Rolling resistance: round fruit slows down and stops instead of rolling forever.
      for (const { body } of pieces) Body.setAngularVelocity(body, body.angularVelocity * 0.97);
      draw();
      frame = pieces.every((p) => p.body.isSleeping) ? 0 : requestAnimationFrame(loop);
    };
    const run = () => {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    };

    const drop = () => {
      // A page with no pile at all (the Stories list): <div data-pile="none">.
      if (document.querySelector<HTMLElement>("main [data-pile]")?.dataset.pile === "none") return;
      engine = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
      engine.gravity.y = 1.2;
      walls = bounds();
      Composite.add(engine.world, walls);

      const unit = cmPx();
      const area = el.getBoundingClientRect();
      const width = el.clientWidth;
      const height = el.clientHeight;

      // 1. The fruit floating on screen lets go and falls from where it is. Floating
      //    fruit anywhere else on the page goes too, so nothing is left in the air.
      const cutoutSrcs = new Set(floating);
      const all = [...document.querySelectorAll<HTMLImageElement>("main img")].filter((img) => cutoutSrcs.has(img.getAttribute("src") ?? ""));
      const onScreen = all.filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && getComputedStyle(img).visibility !== "hidden";
      });
      for (const img of all) {
        if (onScreen.includes(img)) continue;
        img.style.visibility = "hidden";
        hidden.push(img);
      }
      for (const img of onScreen) {
        const r = img.getBoundingClientRect();
        const w = img.offsetWidth;
        const h = img.offsetHeight;
        const src = img.getAttribute("src")!;
        pieces.push(piece(bySrc.get(src), src, w, h, r.left + r.width / 2 - area.left, r.top + r.height / 2 - area.top, angleOf(img, document.body)));
        img.style.visibility = "hidden";
        hidden.push(img);
      }

      // 2. All the fruit falls in from above, one after another.
      // A page can keep the pile to its own fruit (a story: <div data-pile='["/photos/…"]'>).
      const only = document.querySelector<HTMLElement>("main [data-pile]")?.dataset.pile;
      const allowed = only ? new Set<string>(JSON.parse(only)) : undefined;
      const list = cutouts
        .filter((c) => c.cm && !c.tags.includes("still") && (!allowed || allowed.has(c.src)))
        .flatMap((c) => (c.tags.includes("many") ? Array.from({ length: HANDFUL }, () => c) : [c]))
        .sort(() => Math.random() - 0.5);
      list.forEach((c, i) => {
        const long = c.cm! * unit;
        const w = (long * c.w) / Math.max(c.w, c.h);
        const h = (long * c.h) / Math.max(c.w, c.h);
        const x = w / 2 + Math.random() * Math.max(1, width - w);
        const y = -h - i * (height / list.length) * 0.6 - Math.random() * 80;
        const p = piece(c, c.src, w, h, x, y, Math.random() * Math.PI * 2);
        Body.setAngularVelocity(p.body, (Math.random() - 0.5) * 0.2);
        pieces.push(p);
      });

      Composite.add(engine.world, pieces.map((p) => p.body));
      document.documentElement.classList.add("pile-down"); // lifts the page's text in front of the pile (globals.css)
      unlift = liftTextLayers();
      draw();
      run();
    };

    // Every hit after the first: the pile jumps, and the bottom of the page gives a little.
    const shake = () => {
      if (!engine) return;
      const side = Math.random() < 0.5 ? -1 : 1;
      for (const { body } of pieces) {
        Sleeping.set(body, false);
        Body.setVelocity(body, {
          x: body.velocity.x + side * (2 + Math.random() * 5),
          y: body.velocity.y - (5 + Math.random() * 8),
        });
        Body.setAngularVelocity(body, body.angularVelocity + (Math.random() - 0.5) * 0.4);
      }
      el.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(10px)" }, { transform: "translateY(-4px)" }, { transform: "translateY(0)" }],
        { duration: 320, easing: "ease-out" },
      );
      run();
    };

    const hit = () => {
      const now = performance.now();
      if (now - lastHit < HIT_GAP) return;
      lastHit = now;
      if (engine) shake();
      else drop();
    };

    // A hit is trying to scroll further down when there's nowhere left to go:
    // the wheel or trackpad, a swipe up on a phone, or the keyboard.
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0 && atBottom()) hit();
    };
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (atBottom() && touchY - e.touches[0].clientY > 40) {
        touchY = e.touches[0].clientY;
        hit();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowDown", "PageDown", "End", " "].includes(e.key) && atBottom()) hit();
    };
    const onResize = () => {
      if (!engine) return;
      Composite.remove(engine.world, walls);
      walls = bounds();
      Composite.add(engine.world, walls);
      for (const { body } of pieces) Sleeping.set(body, false);
      run();
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
      if (engine) Engine.clear(engine);
      for (const img of hidden) img.style.visibility = "";
      document.documentElement.classList.remove("pile-down");
      unlift();
      pieces = [];
      hidden = [];
      el.replaceChildren(); // a new page starts with no pile
    };
  }, [cutouts, floating, pathname]);

  return <div ref={box} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[45] h-[100svh] overflow-hidden" />;
}
