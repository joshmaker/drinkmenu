import { describe, expect, it } from 'vitest';
import { addDrink, hasDrink, isEmptyMenu, removeDrink, setText } from './edit';
import { emptyMenu, type Menu } from './menu';

const menuWith = (...ids: number[]): Menu => ({ theme: 'speakeasy', sections: [{ drinks: ids }, { name: 'Later', drinks: [] }] });

describe('menu editing', () => {
  it('adds a drink to the end of a section', () => {
    const menu = menuWith(1);
    expect(addDrink(menu, 0, 2)).toBe(true);
    expect(menu.sections[0].drinks).toEqual([1, 2]);
  });

  it('refuses a drink already on the menu, in any section', () => {
    const menu = menuWith(1);
    expect(addDrink(menu, 1, 1)).toBe(false);
    expect(menu.sections[1]?.drinks).toEqual([]);
    expect(hasDrink(menu, 1)).toBe(true);
  });

  it('ignores a section that does not exist', () => {
    expect(addDrink(menuWith(), 5, 1)).toBe(false);
  });

  it('removes a drink by position', () => {
    const menu = menuWith(1, 2, 3);
    removeDrink(menu, 0, 1);
    expect(menu.sections[0].drinks).toEqual([1, 3]);
  });

  it('treats blank text as no title', () => {
    const menu = emptyMenu();
    setText(menu, 'title', 'Bar');
    expect(menu.title).toBe('Bar');
    setText(menu, 'title', '   ');
    expect('title' in menu).toBe(false);
  });

  it('knows when a menu is empty', () => {
    expect(isEmptyMenu(emptyMenu())).toBe(true);
    expect(isEmptyMenu({ ...emptyMenu(), subtitle: 'x' })).toBe(false);
    expect(isEmptyMenu(menuWith(1))).toBe(false);
    expect(isEmptyMenu(menuWith())).toBe(false); // has a named section
  });
});
