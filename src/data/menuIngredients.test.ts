import { describe, expect, it } from 'vitest';
import { type Drink, ingredientLine, menuIngredients } from './dataset';

const drink = (...names: string[]): Drink => ({
  id: 1,
  name: 'Test',
  method: '',
  source: '',
  ingredients: names.map((ingredient) => ({ quantity: '1', unit: 'ml', ingredient })),
});

describe('menuIngredients', () => {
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
