/**
 * The color of each gelato, as it looks in the cup. Until a flavor has photos,
 * a circle of this color stands in for them.
 */
const GELATO: Record<string, string> = {
  zabaione: "#ebc46a", // sambayón: egg-yolk custard
  chocolate: "#4b2a20", // fondente
  pistachio: "#a9b57a",
  "fior-di-latte": "#e2d3b3", // milk-white, a shade deeper so it shows on the cream
  "fig-and-port": "#7e3b52",
  "peanut-butter-dulce-de-leche": "#c48a52",
  "rum-caramelized-banana": "#d9ae5c",
  "lemon-sorbet": "#f2e27d",
  "passion-fruit-sorbet": "#f0b030",
  "blackberry-gelato": "#6e2a5c",
  "mascarpone-gelato": "#ead29e", // likewise
};

/** Every gelato color, for stand-ins that aren't one flavor's (a story card). */
export const GELATO_PALETTE = Object.values(GELATO);

/**
 * Only the light gelato colors, for stand-ins that fall behind the words (the
 * home, a story): black type has to stay readable over them.
 */
export const LIGHT_GELATO_PALETTE = GELATO_PALETTE.filter((hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5;
});

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A flavor's gelato color, by its slug or its name. A flavor not in the list still gets one, always the same. */
export function gelatoColor(flavor: string): string {
  const found = GELATO[flavor] ?? GELATO[slugify(flavor)];
  if (found) return found;
  let hash = 0;
  for (const char of flavor) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return GELATO_PALETTE[hash % GELATO_PALETTE.length];
}
