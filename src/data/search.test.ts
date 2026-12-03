import { describe, expect, it } from 'vitest';
import drinks from '../../data/cocktails.json';
import type { Drink } from './dataset';
import { createDrinkSearch } from './search';

const search = createDrinkSearch(drinks as Drink[]);
const names = (q: string) => search.search(q).map((d) => d.name);

describe('drink search', () => {
  it('finds a drink by exact name first', () => {
    expect(names('Negroni')[0]).toBe('Negroni');
  });

  it('finds drinks from a partial name', () => {
    expect(names('boulev')).toContain('Boulevardier');
  });

  it('ignores punctuation in names', () => {
    expect(names('bees knees')).toContain("Bee's Knees");
    expect(names('old fashioned')[0]).toMatch(/^Old[- ]Fashioned$/);
  });

  it('tolerates typos', () => {
    expect(names('daquiri')).toContain('Daiquiri');
  });

  it('ignores accents', () => {
    expect(search.search('creme de cacao').length).toBeGreaterThan(0);
  });

  it('finds drinks by ingredient', () => {
    const results = search.search('chartreuse');
    expect(results.some((d) => d.ingredients.some((i) => /chartreuse/i.test(i.ingredient)))).toBe(true);
  });

  it('requires every word of a multi-word query to match', () => {
    const results = search.search('gin campari', 50);
    expect(results.map((d) => d.name)).toContain('Negroni');
    for (const d of results) {
      const text = d.ingredients.map((i) => i.ingredient).join(' ').toLowerCase();
      expect(text, d.name).toMatch(/gin/);
    }
  });

  it('returns nothing for a blank query and respects the limit', () => {
    expect(search.search('  ')).toEqual([]);
    expect(search.search('gin', 3)).toHaveLength(3);
  });

  it('leaves out hidden drinks', () => {
    const hidden: Drink = { id: 9999, name: 'Secret Sour', method: '', source: '', ingredients: [], hidden: true };
    expect(createDrinkSearch([hidden]).search('Secret Sour')).toEqual([]);
  });
});
