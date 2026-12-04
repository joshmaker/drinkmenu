/**
 * Full recipes for the recipe modal. They live apart from cocktails.json, in
 * public/recipes/<floor(id / 100)>.json, so the startup download stays small; a bucket is fetched
 * the first time one of its drinks is opened. Drinks without an entry (hidden ones, or a file that
 * failed to load) fall back to what cocktails.json has.
 *
 * Only what the source says is shown: no directions or glass are made up (docs/RECIPE_MODAL.md).
 */
import type { Drink } from './dataset';

/** Ids per bucket file; must match RECIPE_BUCKET in data/validate.py and BUCKET in the generator. */
export const BUCKET = 100;

export interface RecipeIngredient {
  /** Absent when the source gives no measure ("top with soda"). */
  amount?: number;
  /** "oz", "ml", "dash", "tsp"…; absent for a count ("1 egg white"). */
  unit?: string;
  name: string;
  /** How it's prepared or used: "muddled", "to top", "optional"… */
  note?: string;
}

export interface RecipeSource {
  name: string;
  /** Absent for the fallback built from cocktails.json, which only has a name. */
  kind?: 'book' | 'youtube' | 'podcast' | 'website';
  link?: string;
}

export interface RecipeVideo {
  id: string;
  /** Second the drink starts at. */
  start?: number;
  channel?: string;
}

export type RecipeRef =
  | { type: 'book'; title: string; page?: number }
  | { type: 'website'; name: string; url: string }
  | { type: 'podcast'; title: string; url: string };

export interface RecipeCredit {
  relation: string;
  name: string;
}

/** One entry of a bucket file. */
export interface Recipe {
  name: string;
  /** Optional: never guessed. */
  glassware?: string;
  servings?: number;
  ingredients: RecipeIngredient[];
  /** Only when the source gives directions. */
  instructions?: string[];
  credits?: RecipeCredit[];
  source?: RecipeSource;
  videos?: RecipeVideo[];
  refs?: RecipeRef[];
}

interface Bucket {
  v: number;
  recipes: Record<string, Recipe>;
}

export function bucketOf(id: number): number {
  return Math.floor(id / BUCKET);
}

const buckets = new Map<number, Promise<Record<string, Recipe> | null>>();

function fetchBucket(bucket: number, fetchFn: typeof fetch): Promise<Record<string, Recipe> | null> {
  let pending = buckets.get(bucket);
  if (!pending) {
    pending = fetchFn(`${import.meta.env.BASE_URL}recipes/${bucket}.json`)
      .then(async (res) => {
        if (!res.ok) return null;
        const body = (await res.json()) as Bucket;
        return body.v === 1 && body.recipes ? body.recipes : null;
      })
      .catch(() => {
        // Offline or similar: forget it, so the next open tries again.
        buckets.delete(bucket);
        return null;
      });
    buckets.set(bucket, pending);
  }
  return pending;
}

/** The drink's full recipe, or null when there isn't one (or it couldn't be loaded). */
export async function loadRecipe(id: number, fetchFn: typeof fetch = fetch): Promise<Recipe | null> {
  const recipes = await fetchBucket(bucketOf(id), fetchFn);
  return recipes?.[String(id)] ?? null;
}

/** Starts loading a drink's bucket (on hover or focus), so the click finds it ready. */
export function prefetchRecipe(id: number, fetchFn: typeof fetch = fetch): void {
  void fetchBucket(bucketOf(id), fetchFn);
}

/** For tests. */
export function clearRecipeCache(): void {
  buckets.clear();
}

/** A recipe from what cocktails.json has, for drinks without an entry (hidden ones). */
export function recipeFromDrink(drink: Drink): Recipe {
  const steps = [drink.method, drink.garnish].map((s) => s?.trim()).filter((s): s is string => !!s);
  const recipe: Recipe = {
    name: drink.name,
    ingredients: drink.ingredients.map((i) => {
      const name = i.ingredient.charAt(0).toUpperCase() + i.ingredient.slice(1);
      const unit = i.unit.trim().toLowerCase();
      const amount = parseQuantity(i.quantity);
      const note = i.note?.trim();
      if (unit === 'top up' || unit === 'fill up') return { name, note: note ? `to top, ${note}` : 'to top' };
      const out: RecipeIngredient = { name };
      if (amount !== undefined) out.amount = amount;
      if (amount !== undefined && unit && unit !== 'piece') out.unit = unit;
      if (note) out.note = note;
      return out;
    }),
  };
  if (drink.glassware) recipe.glassware = drink.glassware;
  if (steps.length) recipe.instructions = steps;
  recipe.source = { name: drink.source };
  return recipe;
}

/** "1 1/2" → 1.5, "3/4" → 0.75, "2-3" → 2 (the first number); undefined when it isn't a number. */
function parseQuantity(q: string): number | undefined {
  const m = q.trim().match(/^(\d+(?:\.\d+)?)(?:\s+(\d+)\/(\d+))?|^(\d+)\/(\d+)/);
  if (!m) return undefined;
  if (m[4]) return Number(m[4]) / Number(m[5]);
  let n = Number(m[1]);
  if (m[2]) n += Number(m[2]) / Number(m[3]);
  return n;
}

// ---------------------------------------------------------------- formatting

const FRACTIONS: [number, string][] = [
  [1 / 8, '⅛'],
  [1 / 6, '⅙'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [3 / 8, '⅜'],
  [1 / 2, '½'],
  [5 / 8, '⅝'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [7 / 8, '⅞'],
];
/** Units whose amounts read as fractions; metric ones stay decimal. */
const METRIC = new Set(['ml', 'gram', 'g', 'cl']);

function amountText(amount: number, fractions: boolean): string {
  if (fractions) {
    const whole = Math.floor(amount + 1e-9);
    const rest = amount - whole;
    if (rest < 0.01) return String(whole);
    const frac = FRACTIONS.find(([v]) => Math.abs(v - rest) < 0.01);
    if (frac) return whole ? `${whole}${frac[1]}` : frac[1];
  }
  return String(Math.round(amount * 100) / 100);
}

const PLURAL: Record<string, string> = {
  dash: 'dashes',
  drop: 'drops',
  pinch: 'pinches',
  spray: 'sprays',
  bottle: 'bottles',
  cup: 'cups',
  part: 'parts',
  teaspoon: 'teaspoons',
  tablespoon: 'tablespoons',
  'bar spoon': 'bar spoons',
  handful: 'handfuls',
  splash: 'splashes',
};
const SHORT: Record<string, string> = { gram: 'g', drops: 'drop' };

/** "¾ oz", "1½ oz", "2 dashes", "30 ml", "1" (a count), or "" when there's no measure. */
export function formatAmount(amount: number | undefined, unit?: string): string {
  if (amount === undefined) return '';
  const u = unit ? (SHORT[unit] ?? unit) : '';
  const n = amountText(amount, !METRIC.has(u));
  if (!u) return n;
  const word = amount > 1 && PLURAL[u] ? PLURAL[u] : u;
  return u === 'g' ? `${n} g` : `${n} ${word}`;
}

/** Glass names (from either data file) as they read after "Serve in". */
const SERVE_IN: Record<string, string> = {
  coupe: 'a coupe',
  'old fashioned': 'an old fashioned glass',
  'old-fashioned': 'an old fashioned glass',
  collins: 'a Collins glass',
  tiki: 'a tiki mug',
  'nick & nora': 'a Nick & Nora glass',
  punch: 'a punch glass',
  flute: 'a flute',
  snifter: 'a snifter',
  goblet: 'a goblet',
  julep: 'a julep cup',
  irish: 'an Irish coffee glass',
  'irish coffee': 'an Irish coffee glass',
  wine: 'a wine glass',
  mule: 'a copper mug',
  'pousse-café': 'a pousse-café glass',
  tumbler: 'a tumbler',
  mug: 'a mug',
};

/** "Serve in a coupe." — or null when the source names no glass. */
export function serveLine(glassware: string | undefined): string | null {
  const g = glassware?.trim().toLowerCase();
  if (!g) return null;
  let phrase = SERVE_IN[g];
  if (!phrase) {
    const noun = /\b(glass|mug|cup|bowl)$/.test(g) ? g : `${g} glass`;
    phrase = `${/^[aeiou]/.test(noun) ? 'an' : 'a'} ${noun}`;
  }
  return `Serve in ${phrase}.`;
}

function list(names: string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`;
}

/** "Recipe by Phil Ward at Death & Co; adapted by …" — or null with no credits. */
export function creditLine(credits: RecipeCredit[] | undefined): string | null {
  const of = (relation: string) => (credits ?? []).filter((c) => c.relation === relation).map((c) => c.name);
  const authors = of('recipe author');
  const bars = of('bar');
  const adapted = of('adapted by');
  const books = of('book');
  const parts: string[] = [];
  if (authors.length) parts.push(`Recipe by ${list(authors)}${bars.length ? ` at ${list(bars)}` : ''}`);
  else if (bars.length) parts.push(`Recipe from ${list(bars)}`);
  if (books.length) parts.push(`${parts.length ? 'originally from' : 'Originally from'} ${list(books)}`);
  if (adapted.length) parts.push(`${parts.length ? 'adapted by' : 'Adapted by'} ${list(adapted)}`);
  return parts.length ? parts.join('; ') : null;
}

/** The page number, when the recipe's own source is a book and the ref gives one. */
export function sourcePage(recipe: Recipe): number | undefined {
  if (recipe.source?.kind !== 'book') return undefined;
  const ref = recipe.refs?.find((r): r is Extract<RecipeRef, { type: 'book' }> => r.type === 'book' && r.title === recipe.source?.name);
  return ref?.page;
}

export function youtubeEmbedUrl(video: RecipeVideo): string {
  const start = video.start ? `&start=${Math.floor(video.start)}` : '';
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0${start}`;
}

export function youtubeWatchUrl(video: RecipeVideo): string {
  const start = video.start ? `&t=${Math.floor(video.start)}s` : '';
  return `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}${start}`;
}
