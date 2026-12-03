import { describe, expect, it } from 'vitest';
import { type Drink, ingredientLine, menuIngredients } from './dataset';

const drink = (...names: string[]): Drink => ({
  id: 1,
  name: 'Test',
  method: '',
  source: '',
  ingredients: names.map((ingredient) => ({ quantity: '1', unit: 'ml', ingredient })),
});

const measured = (...rows: [string, string, string][]): Drink => ({
  id: 1,
  name: 'Test',
  method: '',
  source: '',
  ingredients: rows.map(([quantity, unit, ingredient]) => ({ quantity, unit, ingredient })),
});

describe('menuIngredients', () => {
  it('lists the most plentiful ingredient first, whatever the unit', () => {
    expect(
      menuIngredients(
        measured(['2', 'dash', 'bitters'], ['1', 'teaspoon', 'sugar'], ['60', 'ml', 'rum'], ['1', 'tablespoon', 'syrup'], ['1', 'top up', 'soda'], ['3', 'drops', 'absinthe']),
      ),
    ).toEqual(['rum', 'soda', 'syrup', 'sugar', 'bitters', 'absinthe']);
  });

  it('reads fractions and ranges, and keeps the recipe order for ties', () => {
    expect(menuIngredients(measured(['1/2', 'ml', 'a'], ['2-3', 'ml', 'b'], ['1 1/2', 'ml', 'c'], ['1.5', 'ml', 'd']))).toEqual(['b', 'c', 'd', 'a']);
    expect(menuIngredients(measured(['few', 'drops', 'x'], ['1', 'dash', 'y']))).toEqual(['y', 'x']);
  });

  it('hides the word "fresh"', () => {
    expect(menuIngredients(drink('Fresh lime juice', 'Freshly squeezed lemon juice', 'mint (fresh)', 'Fresh'))).toEqual(['lime juice', 'lemon juice', 'mint']);
    expect(ingredientLine(drink('Fresh Lime Juice', 'Gin'))).toBe('Lime Juice, Gin');
  });

  it('drops ice and plain water but keeps mixers and ice cream', () => {
    expect(
      menuIngredients(drink('Gin', 'Crushed ice', 'Lumps of Ice', 'Water', 'Boiling Water', 'Soda Water', 'Tonic water', 'Orange flower water', 'Vanilla ice cream')),
    ).toEqual(['Gin', 'Soda Water', 'Tonic water', 'Orange flower water', 'Vanilla ice cream']);
  });

  it('turns "(juiced)" fruit into juice', () => {
    expect(menuIngredients(drink('Lemon (juiced)', 'Limes (juiced)'))).toEqual(['Lemon juice', 'Lime juice']);
  });

  it('removes repeats', () => {
    expect(menuIngredients(drink('Lemon Juice', 'Gin', 'Lemon Juice'))).toEqual(['Lemon Juice', 'Gin']);
  });
});

describe('ingredientLine', () => {
  it('joins the names and capitalises only the first letter', () => {
    expect(ingredientLine(drink('dark rum', 'lime juice', 'Angostura bitters'))).toBe('Dark rum, lime juice, Angostura bitters');
  });
});
