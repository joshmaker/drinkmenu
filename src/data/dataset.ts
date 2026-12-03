// `?url` makes Vite copy the file into the build with a content hash in its name,
// so browsers cache it until the data actually changes.
import cocktailsUrl from '../../data/cocktails.json?url';

export interface Ingredient {
  quantity: string;
  unit: string;
  ingredient: string;
  note?: string;
}

export interface Drink {
  id: number;
  name: string;
  method: string;
  ingredients: Ingredient[];
  source: string;
  category?: string;
  garnish?: string;
  glassware?: string;
  /** What the drink is served over: "up", "ice cubes", "crushed ice", "big rock" or "blended". */
  served_on?: string;
  /** Kept only so old menu links still render; not offered in search. */
  hidden?: boolean;
}

export type DrinkIndex = ReadonlyMap<number, Drink>;

export function indexDrinks(drinks: readonly Drink[]): DrinkIndex {
  return new Map(drinks.map((d) => [d.id, d]));
}

/** Ice and plain water are part of the method, not something a guest chooses a drink for. */
function isMethodOnly(name: string): boolean {
  if (/\bice\b(?!\s*cream)/i.test(name)) return true;
  return /\bwater$/i.test(name) && !/soda|tonic|flower|rose|charged/i.test(name);
}

// Roughly how much of the drink each unit is, in ml, to put ingredients in order from most to least.
// Only the order matters, so a dash or a leaf is just "very small" and a top-up "a fair bit".
const ML: Record<string, number> = {
  ml: 1,
  gram: 1,
  teaspoon: 5,
  'bar spoon': 5,
  tablespoon: 15,
  part: 30,
  'top up': 60,
  'fill up': 60,
  splash: 5,
  piece: 3,
  bottle: 30,
  dash: 0.6,
  pinch: 0.3,
  drops: 0.05,
  drop: 0.05,
  spray: 0.2,
  rinse: 0.1,
};

/** How much of the drink an ingredient is, in ml, as best the quantity can be read ("1 1/2" and "2-3" count as the first number). */
function volume(i: Ingredient): number {
  const first = i.quantity.trim().match(/^\d+(?:\.\d+)?(?:\s+(\d+)\/(\d+))?|^(\d+)\/(\d+)/);
  let n = first ? parseFloat(first[0]) : 0;
  if (first?.[1]) n += Number(first[1]) / Number(first[2]);
  else if (first?.[3]) n = Number(first[3]) / Number(first[4]);
  return n * (ML[i.unit.toLowerCase()] ?? 1);
}

/** "Fresh lime juice" is just "lime juice" on a menu. */
function withoutFresh(name: string): string {
  return name
    .replace(/\b(freshly[- ]squeezed|freshly|fresh)\b[\s,-]*/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Ingredient names as they should read on a menu: the most plentiful first, no quantities, no
 * ice or plain water, no "fresh", "lemon (juiced)" shown as "lemon juice", and no repeats. Names
 * are stored in lower case except for brands and places ("dark Jamaican rum", "Angostura bitters").
 */
export function menuIngredients(drink: Drink): string[] {
  const names = drink.ingredients
    .map((i, order) => ({ name: withoutFresh(i.ingredient.trim()), volume: volume(i), order }))
    .filter(({ name }) => name && !isMethodOnly(name))
    .sort((a, b) => b.volume - a.volume || a.order - b.order)
    .map(({ name }) => name.replace(/^(.+?)s? \(juiced\)$/i, '$1 juice'));
  return [...new Set(names)];
}

/** The ingredients as one line of menu text: "Dark rum, lime juice, Angostura bitters". */
export function ingredientLine(drink: Drink): string {
  const line = menuIngredients(drink).join(', ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

export async function loadDrinks(fetchFn: typeof fetch = fetch): Promise<Drink[]> {
  const res = await fetchFn(cocktailsUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Drink[];
}
