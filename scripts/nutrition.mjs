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
// The values per 100 g come from the Notion "Ingredients" database (columns kcal
// to Sodium mg, Fat % and Allergens), read once when this file loads. Each
// pattern below names the Ingredients row it stands for. The numbers written
// here are the fallback: used when there is no NOTION_API_KEY, when Notion
// can't be reached, or when a row or one of its cells is empty. Keep them close
// to Notion: `node scripts/nutrition.mjs --check` lists where they differ.
//
// Values are estimates: cooking, water loss and brands move them a little.
//
//   node scripts/nutrition.mjs formula.json   prints the result for a formula
//   node scripts/nutrition.mjs --check        compares the fallback with Notion

/**
 * kcal, fat, sat (saturated fat), carbs, sugars, protein, fiber in g;
 * sodium in mg. contains: milk, egg, soy, peanut, nuts, wheat, sesame, alcohol.
 */
const I = (kcal, fat, sat, carbs, sugars, protein, fiber, sodium, contains = []) => ({ kcal, fat, sat, carbs, sugars, protein, fiber, sodium, contains });

// [pattern, Ingredients row, fallback values]. Order matters: the first
// pattern that matches a name wins.
export const INGREDIENTS = [
  [/califia/, null, I(300, 30, 25, 7, 0, 1, 0, 33)], // plant-based heavy whip (label estimate), no Ingredients row
  [/lactose[- ]free.*milk/, "Whole milk", I(63, 3.5, 2, 4.8, 4.8, 3.2, 0, 43, ["milk"])],
  [/heavy (cream|whip)|cream 3\d%|^cream$|whipping cream/, "Heavy cream", I(340, 36, 23, 2.8, 2.9, 2.8, 0, 27, ["milk"])],
  [/skim milk|milk powder|\bsmp\b/, "Skim milk powder", I(362, 1, 0.5, 52, 52, 36.2, 0, 535, ["milk"])],
  [/dulce de leche/, "Dulce de leche", I(320, 7.5, 4.5, 55, 50, 7, 0, 120, ["milk"])],
  [/whole milk|^milk$/, "Whole milk", I(63, 3.5, 2, 4.8, 4.8, 3.2, 0, 43, ["milk"])],
  [/mascarpone/, "Mascarpone", I(429, 44, 29, 3.6, 3.6, 4.6, 0, 15, ["milk"])],
  [/egg yolk|yolks/, "Egg yolks (pasteurized)", I(322, 26.5, 9.6, 3.6, 0.6, 15.9, 0, 48, ["egg"])],
  [/brown sugar/, "Brown sugar", I(380, 0, 0, 98, 97, 0.1, 0, 28)],
  [/sucrose|^sugar$|cane sugar/, "Sucrose", I(387, 0, 0, 100, 100, 0, 0, 1)],
  [/dextrose/, "Dextrose (Modernist Pantry)", I(366, 0, 0, 91.5, 91.5, 0, 0, 0)],
  [/glucose/, "Glucose powder (Modernist Pantry, = dextrose)", I(366, 0, 0, 91.5, 91.5, 0, 0, 0)],
  [/lecithin/, "Sunflower lecithin powder", I(700, 80, 15, 0, 0, 0, 0, 0)],
  [/perfect sorbet/, "Perfect Sorbet", I(200, 0, 0, 80, 0, 0, 80, 0)],
  [/perfect gelato|stabili[sz]er/, "Perfect Gelato", I(200, 0, 0, 80, 0, 0, 80, 0)],
  [/salt/, "Salt (fine sea salt)", I(0, 0, 0, 0, 0, 0, 0, 38758)],
  [/\bport\b/, "Tawny port", I(160, 0, 0, 12, 9.5, 0.1, 0, 9, ["alcohol"])],
  [/marsala|wine/, "Marsala wine", I(160, 0, 0, 13.7, 7.8, 0.2, 0, 9, ["alcohol"])],
  [/\brum\b|brandy|cognac/, "Dark rum (40% ABV)", I(231, 0, 0, 0, 0, 0, 0, 1, ["alcohol"])],
  [/vanilla/, "Vanilla extract", I(288, 0, 0, 12.7, 12.7, 0.1, 0, 9, ["alcohol"])],
  [/(bittersweet|dark|semisweet) chocolate|chocolate chips/, "Bittersweet chocolate chips 60% (Ghirardelli)", I(533, 33, 20, 60, 40, 6.7, 6.7, 0, ["soy"])],
  [/cocoa/, "Cocoa powder 100% (Ghirardelli)", I(228, 13.7, 8.1, 57.9, 1.8, 19.6, 37, 21)],
  [/espresso|coffee/, "Espresso powder (instant)", I(241, 0.5, 0.2, 41, 0, 12.2, 0, 37)],
  [/roasted banana|banana,? roasted/, "Banana, roasted", I(119, 0.4, 0.15, 30.4, 16.3, 1.5, 3.5, 1)],
  [/banana/, "Banana, fresh ripe", I(89, 0.3, 0.1, 22.8, 12.2, 1.1, 2.6, 1)],
  [/blackberr/, "Blackberry purée (strained)", I(43, 0.4, 0, 9.6, 4.9, 1.4, 2.5, 1)],
  [/passion fruit concentrate|maracuy.*concentrad/, "Passion fruit concentrate (unsweetened, ~50 °Brix)", I(200, 1.3, 0, 45, 33.3, 2.7, 5, 20)],
  [/passion fruit (pulp|pur)|maracuy/, "Passion fruit pulp (unsweetened)", I(60, 0.4, 0, 13.5, 10, 0.8, 1.5, 6)],
  [/lemon juice|lime juice/, "Lemon juice (fresh)", I(22, 0.2, 0, 6.9, 2.5, 0.35, 0.3, 1)],
  [/pistachio/, "Pistachio paste (100%, unsweetened)", I(572, 46, 5.6, 28, 7.7, 21, 10.3, 6, ["nuts"])],
  [/peanut/, "Peanut butter (smooth, unsweetened)", I(600, 51, 7, 21, 4, 24, 8, 17, ["peanut"])],
  [/\bfigs?\b/, "Figs, fresh", I(74, 0.3, 0.06, 19.2, 16.3, 0.75, 2.9, 1)],
  [/^water$/, "Water", I(0, 0, 0, 0, 0, 0, 0, 0)],
];

// --- Notion Ingredients -----------------------------------------------------

const INGREDIENTS_DB = process.env.NOTION_INGREDIENTS_DATA_SOURCE_ID ?? "43125e57-2512-81d9-92d2-000b63d33338";
/** Notion column for each value. Fat comes from the formulation column Fat %. */
const COLUMNS = { kcal: "kcal", fat: "Fat %", sat: "Sat fat g", carbs: "Carbs g", sugars: "Sugars g", protein: "Protein g", fiber: "Fiber g", sodium: "Sodium mg" };
/** Notion Allergens option → contains. "May contain milk" is a warning, not an ingredient. */
const ALLERGENS = { Milk: "milk", Egg: "egg", Soy: "soy", Peanut: "peanut", "Tree nuts": "nuts", Wheat: "wheat", Sesame: "sesame", Alcohol: "alcohol" };

/** Every Ingredients row by name (lowercase): its values, with null for empty cells. */
async function notionIngredients(key) {
  const rows = new Map();
  let cursor;
  do {
    const res = await fetch(`https://api.notion.com/v1/data_sources/${INGREDIENTS_DB}/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Notion-Version": "2025-09-03", "Content-Type": "application/json" },
      body: JSON.stringify(cursor ? { start_cursor: cursor } : {}),
    });
    if (!res.ok) throw new Error(`Notion ${res.status}${res.status === 404 ? ": share the Ingredients database with the site's connection (••• → Connections)" : ""}`);
    const page = await res.json();
    for (const r of page.results) {
      const p = r.properties;
      const name = (p.Name?.title ?? []).map((t) => t.plain_text).join("").trim();
      if (!name) continue;
      const values = Object.fromEntries(Object.entries(COLUMNS).map(([k, col]) => [k, p[col]?.number ?? null]));
      values.contains = p.Allergens?.multi_select ? p.Allergens.multi_select.map((o) => ALLERGENS[o.name]).filter(Boolean) : null;
      rows.set(name.toLowerCase(), values);
    }
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return rows;
}

/** Where the values came from: "notion", or "fallback" with the reason. */
export let SOURCE = "fallback: no NOTION_API_KEY";
/** Fallback values, kept to compare with Notion (--check). */
const FALLBACK = new Map(INGREDIENTS.map(([re, , v]) => [re, v]));

if (process.env.NOTION_API_KEY) {
  try {
    const rows = await notionIngredients(process.env.NOTION_API_KEY);
    const missing = [];
    for (const entry of INGREDIENTS) {
      const [, row, fallback] = entry;
      if (!row) continue;
      const n = rows.get(row.toLowerCase());
      if (!n) {
        missing.push(row);
        continue;
      }
      const merged = { ...fallback };
      for (const k of Object.keys(COLUMNS)) if (n[k] !== null) merged[k] = n[k];
      if (n.contains) merged.contains = n.contains;
      entry[2] = merged;
    }
    SOURCE = "notion";
    if (missing.length) console.warn(`nutrition: not in Notion Ingredients, using the values in scripts/nutrition.mjs: ${missing.join(", ")}`);
  } catch (error) {
    SOURCE = `fallback: ${error.message}`;
    console.warn(`nutrition: couldn't read Notion Ingredients (${error.message}); using the values in scripts/nutrition.mjs`);
  }
}

export function ingredientFor(name) {
  const n = name.toLowerCase().replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim();
  return INGREDIENTS.find(([re]) => re.test(n))?.[2];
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
  if (process.argv[2] === "--check") {
    console.log(`values from: ${SOURCE}`);
    let same = true;
    for (const [re, row, v] of INGREDIENTS) {
      const f = FALLBACK.get(re);
      const diff = [...Object.keys(COLUMNS).filter((k) => f[k] !== v[k]).map((k) => `${k} ${f[k]} → ${v[k]}`), ...(String(f.contains) !== String(v.contains) ? [`contains [${f.contains}] → [${v.contains}]`] : [])];
      if (diff.length) {
        same = false;
        console.log(`${row ?? re}: ${diff.join(", ")}`);
      }
    }
    if (same) console.log("fallback values match Notion");
  } else {
    const { readFile } = await import("node:fs/promises");
    const text = await readFile(process.argv[2], "utf8");
    console.log(JSON.stringify(nutritionOf(formulaInText(text) ?? []), null, 2));
  }
}
