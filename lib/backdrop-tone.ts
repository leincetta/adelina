/**
 * How light or dark the page is under a point on the screen, for text that
 * floats over everything (the menu, the corner labels): it reads the photo,
 * video or cut-out that's there (in its crop, its circle, seeing through its
 * transparent parts), else the color of the section behind. Browser only.
 *
 * Returns the luminance, 0 (black) to 1 (white).
 */

const SIZE = 48;
const pixels = new Map<string, { data: Uint8ClampedArray; w: number; h: number } | null>();

/** A small copy of an image's pixels, read once per image. */
function pixelsOf(media: HTMLImageElement | HTMLVideoElement) {
  const isVideo = media instanceof HTMLVideoElement;
  const src = isVideo ? "" : media.currentSrc || media.src;
  if (!isVideo && pixels.has(src)) return pixels.get(src) ?? null;
  const nw = isVideo ? media.videoWidth : media.naturalWidth;
  const nh = isVideo ? media.videoHeight : media.naturalHeight;
  if (!nw || !nh) return null;
  const scale = SIZE / Math.max(nw, nh);
  const w = Math.max(1, Math.round(nw * scale));
  const h = Math.max(1, Math.round(nh * scale));
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  let read: { data: Uint8ClampedArray; w: number; h: number } | null = null;
  try {
    ctx.drawImage(media, 0, 0, w, h);
    read = { data: ctx.getImageData(0, 0, w, h).data, w, h };
  } catch {
    read = null; // another site's image: can't be read
  }
  if (!isVideo) pixels.set(src, read);
  return read;
}

const lum = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** The pixel of `media` shown at screen point (x, y), or null if the point misses it. */
function sample(media: HTMLImageElement | HTMLVideoElement, rect: DOMRect, x: number, y: number) {
  // A photo cut into a circle: outside the circle there's no photo.
  const frame = media.parentElement;
  if (frame && getComputedStyle(frame).borderRadius.startsWith("9999")) {
    const f = frame.getBoundingClientRect();
    const r = f.width / 2;
    if ((x - f.left - r) ** 2 + (y - f.top - f.height / 2) ** 2 > r * r) return null;
  }
  const px = pixelsOf(media);
  if (!px) return null;
  // Where in the image that is, with object-fit: cover and its object-position.
  const style = getComputedStyle(media);
  let u = (x - rect.left) / rect.width;
  let v = (y - rect.top) / rect.height;
  if (style.objectFit === "cover") {
    const k = Math.max(rect.width / px.w, rect.height / px.h);
    const shownW = rect.width / k;
    const shownH = rect.height / k;
    const [ox, oy] = style.objectPosition.split(" ").map((p) => (p.endsWith("%") ? parseFloat(p) / 100 : 0.5));
    u = ((px.w - shownW) * ox + u * shownW) / px.w;
    v = ((px.h - shownH) * oy + v * shownH) / px.h;
  }
  const i = (Math.min(px.h - 1, Math.max(0, Math.floor(v * px.h))) * px.w + Math.min(px.w - 1, Math.max(0, Math.floor(u * px.w)))) * 4;
  if (px.data[i + 3] < 128) return null; // a see-through part of a cut-out
  return lum(px.data[i], px.data[i + 1], px.data[i + 2]);
}

/** The first solid background color at or above an element. */
function backgroundOf(el: Element | null): { lum: number; at: Element } | null {
  for (let e = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor.match(/[\d.]+/g)?.map(Number);
    if (c && (c.length < 4 || c[3] > 0.5)) return { lum: lum(c[0], c[1], c[2]), at: e };
  }
  return null;
}

/**
 * Luminance at each point, reading every photo once. `skip` leaves out the
 * floating text itself (and anything inside it).
 */
export function luminanceAt(points: [number, number][], skip: string): number[] {
  const media = [...document.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img, video")]
    .filter((m) => !m.closest(skip))
    .map((m) => ({ m, rect: m.getBoundingClientRect() }))
    .filter(({ rect }) => rect.width && rect.bottom > 0 && rect.top < window.innerHeight);

  return points.map(([x, y]) => {
    // The section actually in front at this point (photos in a rain don't take clicks, so look past them).
    const top = document.elementsFromPoint(x, y).find((e) => !e.closest(skip)) ?? null;
    const back = backgroundOf(top) ?? { lum: 1, at: document.body };
    // The top-most photo here that's drawn above that background, last in the page first.
    for (let i = media.length - 1; i >= 0; i--) {
      const { m, rect } = media[i];
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) continue;
      if (!back.at.contains(m)) continue; // behind a solid section: hidden
      const l = sample(m, rect, x, y);
      if (l !== null) return l;
    }
    return back.lum;
  });
}
