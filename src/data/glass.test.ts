import { describe, expect, it } from 'vitest';
import type { Drink } from './dataset';
import { drinkGarnishes, drinkTint, glassKind, glassLook, sketchTilt } from './glass';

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
  it('guesses from the name when no glass is given', () => {
    expect(glassKind({ name: 'Mai Tai' })).toBe('rocks');
    expect(glassKind({ name: 'Tom Collins' })).toBe('highball');
    expect(glassKind({ name: 'Hot Toddy', method: 'Stir on ice.' })).toBe('mug');
  });
  it('guesses from the ingredients, then the method', () => {
    expect(glassKind({ name: 'Bellini', ingredients: ing('Peach puree', 'Prosecco') })).toBe('flute');
    expect(glassKind({ name: 'Bitter End', ingredients: ing('Campari', 'IPA') })).toBe('highball');
    expect(glassKind({ name: 'X', method: 'Shake, strain into glass filled with ice.' })).toBe('rocks');
    expect(glassKind({ name: 'Bijou', method: 'Stir with ice and strain.' })).toBe('coupe');
    expect(glassKind({ glassware: 'boot' })).toBe('rocks');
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
  it('combines glass, tint and garnish', () => {
    expect(glassLook(drink({ glassware: 'coupe', ingredients: ing('Campari'), garnish: 'Garnish with orange peel.' }))).toEqual({
      glass: 'coupe',
      tint: 'red',
      garnishes: [{ kind: 'twist', citrus: 'orange' }],
      tilt: sketchTilt(1),
    });
  });
});

describe('sketchTilt', () => {
  it('is 2 or 3 degrees either way, the same every time for a drink', () => {
    const tilts = Array.from({ length: 200 }, (_, i) => sketchTilt(i + 1));
    expect(new Set(tilts)).toEqual(new Set([-3, -2, 2, 3]));
    expect(sketchTilt(42)).toBe(sketchTilt(42));
  });
});
