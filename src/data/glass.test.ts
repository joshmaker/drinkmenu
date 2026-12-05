import { describe, expect, it } from 'vitest';
import type { Drink } from './dataset';
import { drinkGarnishes, drinkIce, drinkTint, glassKind, glassLook, normalizeGlassware, sketchTilt } from './glass';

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
  it('ignores case, hyphens, ampersands and a trailing "glass"', () => {
    expect(normalizeGlassware('Old-Fashioned Glass')).toBe('old fashioned');
    expect(normalizeGlassware('Nick & Nora')).toBe('nick and nora');
    expect(glassKind({ glassware: 'old fashioned' })).toBe('rocks');
    expect(glassKind({ glassware: 'Nick & Nora' })).toBe('nick-and-nora');
    expect(glassKind({ glassware: 'nick & nora' })).toBe('nick-and-nora');
    expect(glassKind({ glassware: 'Wine glass' })).toBe('wine');
    expect(glassKind({ glassware: 'pousse-cafe' })).toBe('cordial');
  });
  it('maps the glassware of the recipe dataset', () => {
    expect(glassKind({ glassware: 'tiki' })).toBe('tiki');
    expect(glassKind({ glassware: 'footed pilsner' })).toBe('hurricane');
    expect(glassKind({ glassware: 'punch' })).toBe('rocks');
    expect(glassKind({ glassware: 'julep' })).toBe('julep');
    expect(glassKind({ glassware: 'irish' })).toBe('mug');
    expect(glassKind({ glassware: 'mule' })).toBe('mug');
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
  it('treats aged and dark rums as amber, but not lightly aged ones', () => {
    expect(drinkTint({ ingredients: ing('Lime juice', 'Orgeat', 'Pierre Ferrand Dry Curaçao', 'blended aged rum') })).toBe('amber');
    expect(drinkTint({ ingredients: ing('Column still aged rum (Barbados)', 'Lime juice') })).toBe('amber');
    expect(drinkTint({ ingredients: ing('Black blended rum', 'Lime juice') })).toBe('amber');
    expect(drinkTint({ ingredients: ing('Jamaican rum', 'Lime juice') })).toBe('amber');
    expect(drinkTint({ ingredients: ing('Jamaican overproof rum', 'Lime juice') })).toBe('amber');
    expect(drinkTint({ ingredients: ing('Hamilton Jamaican Pot Still Black', 'Lime juice') })).toBe('amber');
    expect(drinkTint({ ingredients: ing('Jamaica overproof white rum', 'Lime juice') })).toBe('pale');
    expect(drinkTint({ ingredients: ing('Blended lightly aged rum', 'Lime juice') })).toBe('pale');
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
  it('draws a bare fruit name as a round of fruit, with whatever else is listed', () => {
    expect(drinkGarnishes({ garnish: 'Lime and mint' })).toEqual([{ kind: 'wheel', citrus: 'lime' }, { kind: 'mint' }]);
    expect(drinkGarnishes({ garnish: 'Garnish with lemon juice.' })).toEqual([]);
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

describe('drinkIce', () => {
  it('follows served_on', () => {
    expect(drinkIce({ served_on: 'up' }, 'highball')).toBe('none');
    expect(drinkIce({ served_on: 'ice cubes' }, 'coupe')).toBe('cubes');
    expect(drinkIce({ served_on: 'Crushed ice' }, 'rocks')).toBe('crushed');
    expect(drinkIce({ served_on: 'big rock' }, 'rocks')).toBe('rock');
    expect(drinkIce({ served_on: 'blended' }, 'hurricane')).toBe('frozen');
  });
  it('falls back to the glass when the recipe does not say', () => {
    expect(drinkIce({}, 'highball')).toBe('cubes');
    expect(drinkIce({ served_on: 'on a stick' }, 'rocks')).toBe('cubes');
    expect(drinkIce({}, 'julep')).toBe('crushed');
    expect(drinkIce({}, 'coupe')).toBe('none');
  });
});

describe('glassLook', () => {
  it('combines glass, tint and garnish', () => {
    expect(glassLook(drink({ glassware: 'coupe', ingredients: ing('Campari'), garnish: 'Garnish with orange peel.' }))).toEqual({
      glass: 'coupe',
      ice: 'none',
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
