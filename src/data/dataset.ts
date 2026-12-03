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

/**
 * Ingredient names as they should read on a menu: no quantities, no ice or plain water,
 * "lemon (juiced)" shown as "lemon juice", and no repeats. Names are stored in lower case
 * except for brands and places ("dark Jamaican rum", "Angostura bitters").
 */
export function menuIngredients(drink: Drink): string[] {
  const names = drink.ingredients
    .map((i) => i.ingredient.trim())
    .filter((name) => name && !isMethodOnly(name))
    .map((name) => name.replace(/^(.+?)s? \(juiced\)$/i, '$1 juice'));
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
