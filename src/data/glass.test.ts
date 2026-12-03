import { describe, expect, it } from 'vitest';
import type { Drink } from './dataset';
import { drinkGarnishes, drinkTint, glassKind, glassLook } from './glass';

const ing = (...names: string[]) => names.map((ingredient) => ({ quantity: '1', unit: 'oz', ingredient }));
const drink = (over: Partial<Drink>): Drink => ({ id: 1, name: 'X', method: '', source: 's', ingredients: [], ...over });

describe('glassKind', () => {
  it('maps glassware names to drawings', () => {
    expect(glassKind({ glassware: 'collins' })).toBe('highball');
    expect(glassKind({ glassware: 'old-fashioned' })).toBe('rocks');
    expect(glassKind({ glassware: 'cocktail' })).toBe('martini');
    expect(glassKind({ glassware: 'pousse-café' })).toBe('cordial');
    expect(glassKind({ glassware: 'julep cup' })).toBe('julep');
  });
  it('is null when the glass is unknown or not given', () => {
    expect(glassKind({})).toBeNull();
    expect(glassKind({ glassware: 'boot' })).toBeNull();
  });
});

describe('drinkTint', () => {
  it('lets a strong colour win over a weak one', () => {
    expect(drinkTint({ ingredients: ing('Rum', 'Orange juice', 'Grenadine') })).toBe('red');
    expect(drinkTint({ ingredients: ing('Bourbon', 'Pineapple juice') })).toBe('amber');
  });
  it('ignores white crème de cacao and menthe', () => {
    expect(drinkTint({ ingredients: ing('White crème de cacao', 'Heavy cream') })).toBe('cream');
    expect(drinkTint({ ingredients: ing('Gin', 'White crème de menthe') })).toBe('pale');
    expect(drinkTint({ ingredients: ing('Crème de menthe', 'Brandy') })).toBe('green');
  });
  it('defaults to pale', () => {
    expect(drinkTint({ ingredients: ing('Gin', 'Dry vermouth') })).toBe('pale');
  });
});

describe('drinkGarnishes', () => {
  it('tells twists from wheels, with the fruit', () => {
    expect(drinkGarnishes({ garnish: 'Garnish with lemon twist.' })).toEqual([{ kind: 'twist', citrus: 'lemon' }]);
    expect(drinkGarnishes({ garnish: 'Garnish with lime wedge.' })).toEqual([{ kind: 'wheel', citrus: 'lime' }]);
    expect(drinkGarnishes({ garnish: 'Garnish with twist of lemon.' })).toEqual([{ kind: 'twist', citrus: 'lemon' }]);
  });
  it('finds several garnishes, once each', () => {
    expect(drinkGarnishes({ garnish: 'Garnish with orange slice; maraschino cherry; the orange slice and cherry.' })).toEqual([
      { kind: 'wheel', citrus: 'orange' },
      { kind: 'cherry' },
    ]);
  });
  it('is empty when there is nothing to draw', () => {
    expect(drinkGarnishes({})).toEqual([]);
    expect(drinkGarnishes({ garnish: 'Garnish with top with 1 oz. club soda.' })).toEqual([]);
  });
});

describe('glassLook', () => {
  it('is null without a glass', () => {
    expect(glassLook(drink({ ingredients: ing('Gin') }))).toBeNull();
  });
  it('combines glass, tint and garnish', () => {
    expect(glassLook(drink({ glassware: 'coupe', ingredients: ing('Campari'), garnish: 'Garnish with orange peel.' }))).toEqual({
      glass: 'coupe',
      tint: 'red',
      garnishes: [{ kind: 'twist', citrus: 'orange' }],
    });
  });
});
