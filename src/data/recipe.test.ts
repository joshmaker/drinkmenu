import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Drink } from './dataset';
import {
  bucketOf,
  clearRecipeCache,
  creditLine,
  formatAmount,
  loadRecipe,
  type Recipe,
  recipeFromDrink,
  serveLine,
  sourcePage,
  youtubeEmbedUrl,
  youtubeWatchUrl,
} from './recipe';

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const mai: Recipe = { name: 'Mai Tai', ingredients: [{ amount: 2, unit: 'oz', name: 'Rum' }] };

describe('loadRecipe', () => {
  beforeEach(() => clearRecipeCache());

  it('fetches the bucket for floor(id / 100) once and reads entries from it', async () => {
    const fetchFn = vi.fn(async () => response({ v: 1, recipes: { '1234': mai, '1299': { ...mai, name: 'Other' } } }));
    expect(bucketOf(1234)).toBe(12);
    expect(await loadRecipe(1234, fetchFn)).toEqual(mai);
    expect((await loadRecipe(1299, fetchFn))?.name).toBe('Other');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn).toHaveBeenCalledWith('/recipes/12.json');
  });

  it('gives null for an id missing from its bucket, a 404, or an unknown format', async () => {
    expect(await loadRecipe(5, async () => response({ v: 1, recipes: {} }))).toBeNull();
    expect(await loadRecipe(105, async () => response({}, 404))).toBeNull();
    expect(await loadRecipe(205, async () => response({ v: 2, things: {} }))).toBeNull();
  });

  it('tries again after a network failure', async () => {
    const fetchFn = vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue(response({ v: 1, recipes: { '7': mai } }));
    expect(await loadRecipe(7, fetchFn)).toBeNull();
    expect(await loadRecipe(7, fetchFn)).toEqual(mai);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
});

describe('formatAmount', () => {
  it('writes imperial amounts as fractions', () => {
    expect(formatAmount(0.75, 'oz')).toBe('¾ oz');
    expect(formatAmount(1.5, 'oz')).toBe('1½ oz');
    expect(formatAmount(2, 'oz')).toBe('2 oz');
    expect(formatAmount(0.333, 'oz')).toBe('⅓ oz');
    expect(formatAmount(0.125, 'tsp')).toBe('⅛ tsp');
  });
  it('keeps metric amounts decimal', () => {
    expect(formatAmount(22.5, 'ml')).toBe('22.5 ml');
    expect(formatAmount(30, 'ml')).toBe('30 ml');
    expect(formatAmount(5, 'gram')).toBe('5 g');
  });
  it('pluralises counted units and leaves plain counts bare', () => {
    expect(formatAmount(2, 'dash')).toBe('2 dashes');
    expect(formatAmount(1, 'dash')).toBe('1 dash');
    expect(formatAmount(3, 'drop')).toBe('3 drops');
    expect(formatAmount(1, undefined)).toBe('1');
    expect(formatAmount(undefined, 'oz')).toBe('');
  });
  it('falls back to a rounded decimal for odd amounts', () => {
    expect(formatAmount(0.4, 'oz')).toBe('0.4 oz');
  });
});

describe('serveLine', () => {
  it('names the glass with the right article', () => {
    expect(serveLine('coupe')).toBe('Serve in a coupe.');
    expect(serveLine('old fashioned')).toBe('Serve in an old fashioned glass.');
    expect(serveLine('old-fashioned')).toBe('Serve in an old fashioned glass.');
    expect(serveLine('tiki')).toBe('Serve in a tiki mug.');
    expect(serveLine('hurricane')).toBe('Serve in a hurricane glass.');
    expect(serveLine('Wine glass')).toBe('Serve in a wine glass.');
    expect(serveLine('copper mug')).toBe('Serve in a copper mug.');
  });
  it('says nothing when the glass is not known', () => {
    expect(serveLine(undefined)).toBeNull();
    expect(serveLine('  ')).toBeNull();
  });
});

describe('creditLine', () => {
  it('joins authors, bar, original book and adapter', () => {
    expect(
      creditLine([
        { relation: 'recipe author', name: 'Martin Cate' },
        { relation: 'bar', name: "Smuggler's Cove" },
      ]),
    ).toBe("Recipe by Martin Cate at Smuggler's Cove");
    expect(
      creditLine([
        { relation: 'recipe author', name: 'A' },
        { relation: 'recipe author', name: 'B' },
        { relation: 'recipe author', name: 'C' },
      ]),
    ).toBe('Recipe by A, B & C');
    expect(creditLine([{ relation: 'bar', name: 'Death & Co' }])).toBe('Recipe from Death & Co');
    expect(
      creditLine([
        { relation: 'book', name: 'The Savoy Cocktail Book' },
        { relation: 'adapted by', name: 'Jeff Berry' },
      ]),
    ).toBe('Originally from The Savoy Cocktail Book; adapted by Jeff Berry');
    expect(creditLine(undefined)).toBeNull();
  });
});

describe('recipeFromDrink', () => {
  const drink: Drink = {
    id: 9,
    name: 'Old Thing',
    method: '',
    source: 'Some Book',
    ingredients: [
      { quantity: '1 1/2', unit: 'ml', ingredient: 'dark rum' },
      { quantity: '1', unit: 'piece', ingredient: 'egg white' },
      { quantity: '', unit: 'top up', ingredient: 'soda water' },
    ],
  };

  it('makes up no directions and no glass', () => {
    const r = recipeFromDrink(drink);
    expect(r.instructions).toBeUndefined();
    expect(r.glassware).toBeUndefined();
    expect(r.source).toEqual({ name: 'Some Book' });
  });

  it('keeps the quantities it has and capitalises names', () => {
    expect(recipeFromDrink(drink).ingredients).toEqual([
      { amount: 1.5, unit: 'ml', name: 'Dark rum' },
      { amount: 1, name: 'Egg white' },
      { name: 'Soda water', note: 'to top' },
    ]);
  });

  it('uses the method, garnish and glass when the record has them', () => {
    const r = recipeFromDrink({ ...drink, method: 'Shake.', garnish: 'Garnish with mint.', glassware: 'coupe' });
    expect(r.instructions).toEqual(['Shake.', 'Garnish with mint.']);
    expect(r.glassware).toBe('coupe');
  });
});

describe('sourcePage and video links', () => {
  it('finds the page in the source book', () => {
    const r: Recipe = { ...mai, source: { name: 'Easy Tiki', kind: 'book' }, refs: [{ type: 'book', title: 'Easy Tiki', page: 77 }] };
    expect(sourcePage(r)).toBe(77);
    expect(sourcePage({ ...r, source: { name: 'Easy Tiki', kind: 'youtube' } })).toBeUndefined();
  });

  it('starts the video at the right second', () => {
    expect(youtubeEmbedUrl({ id: '6M6Xu_URmPg', start: 244 })).toBe('https://www.youtube-nocookie.com/embed/6M6Xu_URmPg?autoplay=1&rel=0&start=244');
    expect(youtubeEmbedUrl({ id: '6M6Xu_URmPg' })).toBe('https://www.youtube-nocookie.com/embed/6M6Xu_URmPg?autoplay=1&rel=0');
    expect(youtubeWatchUrl({ id: '6M6Xu_URmPg', start: 244 })).toBe('https://www.youtube.com/watch?v=6M6Xu_URmPg&t=244s');
  });
});

// The generated files are what the app will actually read.
describe('public/recipes', () => {
  it('formats every amount and unit in the real data without falling back to odd decimals', () => {
    const bucket = JSON.parse(readFileSync(new URL('../../public/recipes/16.json', import.meta.url), 'utf8')) as { recipes: Record<string, Recipe> };
    const odd = Object.values(bucket.recipes)
      .flatMap((r) => r.ingredients)
      .filter((i) => i.amount !== undefined && i.unit === 'oz')
      .map((i) => formatAmount(i.amount, i.unit))
      .filter((s) => /\.\d{2}/.test(s));
    expect(odd).toEqual([]);
  });
});
