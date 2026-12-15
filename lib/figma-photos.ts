import photos from "./figma-photos.json";

/**
 * Photos dropped into the boxes on the "Assets" page of the Adelina brand file
 * in Figma, pulled in by `npm run figma:sync`. Keyed by the box's layer name:
 * "<page> / <section> / <label>", e.g. "stories/sala / Opening / Juliana's table".
 */
const PHOTOS = photos as Record<string, string>;

/** The slot key for a label inside a scope ("<page> / <section>"). */
export function slot(scope: string | undefined, label: string): string | undefined {
  return scope ? `${scope} / ${label}` : undefined;
}

export function figmaPhoto(key: string | undefined): string | undefined {
  return key ? PHOTOS[key] : undefined;
}
