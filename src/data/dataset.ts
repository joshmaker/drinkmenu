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

export async function loadDrinks(fetchFn: typeof fetch = fetch): Promise<Drink[]> {
  const res = await fetchFn(cocktailsUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Drink[];
}
