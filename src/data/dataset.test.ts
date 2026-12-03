import { describe, expect, it } from 'vitest';
import drinks from '../../data/cocktails.json';
import type { Drink } from './dataset';

// Shared menu URLs reference drinks by id, so these guarantees must hold for every build.
describe('cocktails.json', () => {
  const data = drinks as Drink[];

  it('has a unique positive integer id on every drink', () => {
    const ids = data.map((d) => d.id);
    expect(ids.every((id) => Number.isInteger(id) && id > 0)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has a name and at least one ingredient on every drink', () => {
    for (const d of data) {
      expect(d.name.trim(), `drink ${d.id}`).not.toBe('');
      expect(d.ingredients.length, `drink ${d.id}`).toBeGreaterThan(0);
    }
  });
});
