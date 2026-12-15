// Works out a flavor's nutrition and diet labels from its recipe.
//
// The sync (scripts/notion-media.mjs) reads the formula on each flavor's
// recipe page in Notion, privately, and keeps only what this file returns:
// totals per 100 g and the labels. The formula itself never reaches the site.
//
// The formula is the first one on the recipe page: either a JSON block with
// "ingredients": [{ "name", "amountGrams" }] or a table whose first column is
// "Ingredient" (or "Product") and second the grams. A flavor whose formula has
// an ingredient this file doesn't know gets no nutrition, and the sync says
// which ingredient to add below.
//
// Values per 100 g, from USDA FoodData Central or the maker's label, rounded.
// They are estimates: cooking, water loss and brands move them a little.
//
//   node scripts/nutrition.mjs formula.json   prints the result for a formula

/**
 * kcal, fat, sat (saturated fat), carbs, sugars, protein, fiber in g;
 * sodium in mg. contains: milk, egg, soy, peanut, nuts, alcohol.
 */
const I = (kcal, fat, sat, carbs, sugars, protein, fiber, sodium, contains = []) => ({ kcal, fat, sat, carbs, sugars, protein, fiber, sodium, contains });

// Order matters: the first pattern that matches a name wins.
export const INGREDIENTS = [
  [/lactose[- ]free.*milk/, I(61, 3.3, 1.9, 4.8, 4.8, 3.2, 0, 43, ["milk"])],
  [/heavy (cream|whip)|cream 3\d%|^cream$|whipping cream/, I(340, 36, 23, 2.8, 2.9, 2.8, 0, 27, ["milk"])],
  [/skim milk|milk powder|\bsmp\b/, I(362, 0.8, 0.5, 52, 52, 36, 0, 535, ["milk"])],
  [/whole milk|^milk$/, I(61, 3.3, 1.9, 4.8, 4.8, 3.2, 0, 43, ["milk"])],
  [/mascarpone/, I(429, 44, 29, 3.6, 3.6, 4.6, 0, 15, ["milk"])],
  [/egg yolk|yolks/, I(322, 26.5, 9.6, 3.6, 0.6, 15.9, 0, 48, ["egg"])],
  [/sucrose|^sugar$|cane sugar/, I(387, 0, 0, 100, 100, 0, 0, 1)],
  [/dextrose|glucose/, I(375, 0, 0, 92, 92, 0, 0, 1)],
  [/lecithin/, I(700, 80, 15, 0, 0, 0, 0, 0)],
  [/perfect (gelato|sorbet)|stabili[sz]er/, I(200, 0, 0, 80, 0, 0, 80, 0)],
  [/salt/, I(0, 0, 0, 0, 0, 0, 0, 38758)],
  [/marsala|port\b|wine/, I(160, 0, 0, 14, 8, 0.1, 0, 9, ["alcohol"])],
  [/rum|brandy|cognac/, I(231, 0, 0, 0, 0, 0, 0, 1, ["alcohol"])],
  [/vanilla/, I(288, 0.1, 0, 12.6, 12.6, 0.1, 0, 9)],
  [/(bittersweet|dark|semisweet) chocolate|chocolate chips/, I(520, 33, 20, 57, 43, 6, 7, 10, ["milk", "soy"])],
  [/cocoa/, I(228, 13.7, 8, 58, 1.8, 19.6, 37, 21)],
  [/espresso|coffee/, I(240, 0.5, 0.2, 41, 0, 12, 0, 72)],
  [/roasted banana/, I(115, 0.4, 0.15, 29.6, 15.9, 1.4, 3.4, 1)],
  [/banana/, I(89, 0.3, 0.1, 22.8, 12.2, 1.1, 2.6, 1)],
  [/blackberr/, I(43, 0.5, 0, 9.6, 4.9, 1.4, 2.5, 1)],
  [/passion fruit (pulp|pur)|maracuy/, I(60, 0.4, 0, 14, 9, 1, 1.5, 10)],
  [/lemon juice|lime juice/, I(22, 0.2, 0, 6.9, 2.5, 0.4, 0.3, 1)],
  [/^water$/, I(0, 0, 0, 0, 0, 0, 0, 0)],
];

export function ingredientFor(name) {
  const n = name.toLowerCase().replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim();
  return INGREDIENTS.find(([re]) => re.test(n))?.[1];
}

const KEYS = ["kcal", "fat", "sat", "carbs", "sugars", "protein", "fiber", "sodium"];

/**
 * @param {{name: string, grams: number}[]} lines
 * @returns {{per100: Record<string, number>, contains: string[], labels: string[]} | {unknown: string[]}}
 */
export function nutritionOf(lines) {
  const unknown = lines.filter((l) => !ingredientFor(l.name)).map((l) => l.name);
  if (unknown.length) return { unknown };
  const total = lines.reduce((s, l) => s + l.grams, 0);
  const per100 = Object.fromEntries(KEYS.map((k) => [k, 0]));
  const contains = new Set();
  for (const l of lines) {
    const v = ingredientFor(l.name);
    for (const k of KEYS) per100[k] += (v[k] * l.grams) / total;
    v.contains.forEach((c) => contains.add(c));
  }
  for (const k of KEYS) per100[k] = k === "kcal" || k === "sodium" ? Math.round(per100[k]) : Math.round(per100[k] * 10) / 10;
  const labels = [];
  if (!contains.has("milk") && !contains.has("egg")) labels.push("Vegan");
  if (!contains.has("milk")) labels.push("Lactose-free");
  return { per100, contains: [...contains], labels };
}

const number = (s) => {
  const m = String(s).replace(",", "").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : NaN;
};

/** The ingredients of the first JSON formula in a piece of text, if any. */
export function formulaInText(text) {
  for (let start = text.indexOf("{"); start !== -1; start = text.indexOf("{", start + 1)) {
    let depth = 0;
    for (let i = start; i < text.length; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}" && --depth === 0) {
        try {
          const o = JSON.parse(text.slice(start, i + 1));
          if (Array.isArray(o.ingredients))
            return o.ingredients.map((x) => ({ name: String(x.name), grams: Number(x.amountGrams ?? x.grams) })).filter((x) => x.grams > 0);
        } catch {}
        break;
      }
    }
  }
  return null;
}

/** The ingredients of a table given as rows of cell strings, if it is a formula table. */
export function formulaInTable(rows) {
  if (!rows.length || !/ingredient|product/i.test(rows[0][0] ?? "")) return null;
  const lines = rows
    .slice(1)
    .filter((r) => r[0] && !/^total/i.test(r[0].trim()))
    .map((r) => ({ name: r[0].trim(), grams: number(r[1]) }))
    .filter((x) => x.grams > 0);
  return lines.length ? lines : null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFile } = await import("node:fs/promises");
  const text = await readFile(process.argv[2], "utf8");
  console.log(JSON.stringify(nutritionOf(formulaInText(text) ?? []), null, 2));
}
