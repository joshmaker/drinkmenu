import Fuse, { type FuseResult, type IFuseOptions } from 'fuse.js';
import type { Drink } from './dataset';

export interface DrinkSearch {
  search(query: string, limit?: number): Drink[];
}

const OPTIONS: IFuseOptions<Drink> = {
  keys: [
    { name: 'name', weight: 3, getFn: (d) => normalize(d.name) },
    { name: 'ingredientNames', weight: 1, getFn: (d) => d.ingredients.map((i) => i.ingredient) },
    { name: 'source', weight: 0.5 },
  ],
  threshold: 0.35,
  ignoreLocation: true, // match anywhere in the text, not just near the start
  ignoreDiacritics: true, // "creme" finds "Crème"
  includeScore: true,
};
const KEYS = ['name', 'ingredientNames', 'source'];

/** "Bee's Knees" and "bees knees", "Old-Fashioned" and "old fashioned" should look the same. */
function normalize(text: string): string {
  return text.replace(/['’.]/g, '').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** A phrase that matches a drink name this well is almost certainly what was meant. */
const STRONG_NAME_MATCH = 0.2;

/**
 * Search over drinks that can go on a menu (hidden drinks are left out).
 *
 * - One word: fuzzy, so typos work ("daquiri"). Name counts most, then ingredients, then source.
 * - Several words: drinks whose name closely matches the whole phrase ("mai tai") come first,
 *   then drinks containing every word somewhere ("gin campari" = both ingredients).
 */
export function createDrinkSearch(drinks: Iterable<Drink>): DrinkSearch {
  const visible = [...drinks].filter((d) => !d.hidden);
  const fuzzy = new Fuse(visible, OPTIONS);
  const exact = new Fuse(visible, { ...OPTIONS, useExtendedSearch: true });

  return {
    search(query, limit = 8) {
      const q = normalize(query);
      if (!q) return [];
      const words = q.split(/\s+/);
      if (words.length === 1) return rank(fuzzy.search(q, { limit: limit * 3 }), q).slice(0, limit);

      const phrase = fuzzy.search({ name: q }, { limit }).filter((r) => (r.score ?? 1) <= STRONG_NAME_MATCH);
      // Extended search: 'word means "contains word".
      const allWords = exact.search({ $and: words.map((w) => ({ $or: KEYS.map((k) => ({ [k]: `'${w}` })) })) });
      return dedupe([...rank(phrase, q), ...rank(allWords, q)]).slice(0, limit);
    },
  };
}

function rank(results: FuseResult<Drink>[], query: string): Drink[] {
  return results
    .sort((a, b) => (a.score ?? 1) - (b.score ?? 1) || nameRank(a.item, query) - nameRank(b.item, query))
    .map((r) => r.item);
}

/** Among equally good matches, prefer names that start with what was typed. */
function nameRank(drink: Drink, query: string): number {
  const name = normalize(drink.name).toLowerCase();
  const q = query.toLowerCase();
  return name === q ? 0 : name.startsWith(q) ? 1 : 2;
}

function dedupe(drinks: Drink[]): Drink[] {
  const seen = new Set<number>();
  return drinks.filter((d) => !seen.has(d.id) && seen.add(d.id));
}
