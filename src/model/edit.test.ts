import { describe, expect, it } from 'vitest';
import {
  addDrink,
  addSection,
  canMoveDrink,
  canMoveSection,
  canRemoveSection,
  hasDrink,
  isEmptyMenu,
  moveDrinkBy,
  moveDrinkTo,
  moveDrinkToPosition,
  moveSection,
  removeDrink,
  removeSection,
  renameSection,
  setText,
} from './edit';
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
    expect(isEmptyMenu(menuWith())).toBe(false); // has a second section
    expect(isEmptyMenu({ ...emptyMenu(), sections: [{ name: 'Tiki', drinks: [] }] })).toBe(false);
  });
});

describe('sections', () => {
  const menu3 = (): Menu => ({
    theme: 'speakeasy',
    sections: [{ drinks: [1] }, { name: 'A', drinks: [2, 3] }, { name: 'B', drinks: [4] }],
  });

  it('adds and renames a named section', () => {
    const menu = emptyMenu();
    const i = addSection(menu);
    renameSection(menu, i, 'Tiki');
    expect(menu.sections).toEqual([{ drinks: [] }, { name: 'Tiki', drinks: [] }]);
  });

  it('renames, moves and deletes the first section like any other', () => {
    const menu = menu3();
    renameSection(menu, 0, 'Classics');
    expect(menu.sections[0].name).toBe('Classics');
    expect(canMoveSection(menu, 0, -1)).toBe(false);
    expect(moveSection(menu, 0, 1)).toBe(true);
    expect(menu.sections.map((s) => s.name)).toEqual(['A', 'Classics', 'B']);
  });

  it('moves the drinks of a deleted section into the section above', () => {
    const menu = menu3();
    removeSection(menu, 2);
    expect(menu.sections).toEqual([{ drinks: [1] }, { name: 'A', drinks: [2, 3, 4] }]);
  });

  it('moves the drinks of a deleted first section to the start of the next', () => {
    const menu = menu3();
    removeSection(menu, 0);
    expect(menu.sections).toEqual([{ name: 'A', drinks: [1, 2, 3] }, { name: 'B', drinks: [4] }]);
  });

  it('never deletes the last section', () => {
    const menu = emptyMenu();
    expect(canRemoveSection(menu, 0)).toBe(false);
    removeSection(menu, 0);
    expect(menu.sections).toHaveLength(1);
  });

  it('reorders sections', () => {
    const menu = menu3();
    expect(canMoveSection(menu, 2, 1)).toBe(false);
    expect(moveSection(menu, 2, -1)).toBe(true);
    expect(menu.sections.map((s) => s.name)).toEqual([undefined, 'B', 'A']);
  });
});

describe('moving drinks', () => {
  const menu3 = (): Menu => ({
    theme: 'speakeasy',
    sections: [{ drinks: [1] }, { name: 'A', drinks: [2, 3] }, { name: 'Empty', drinks: [] }, { name: 'B', drinks: [4] }],
  });
  const ids = (m: Menu) => m.sections.map((s) => s.drinks);

  it('moves within a section', () => {
    const menu = menu3();
    expect(moveDrinkBy(menu, { section: 1, position: 0 }, 1)).toEqual({ section: 1, position: 1 });
    expect(ids(menu)).toEqual([[1], [3, 2], [], [4]]);
  });

  it('crosses into the next section at its start, and the previous at its end', () => {
    const menu = menu3();
    expect(moveDrinkBy(menu, { section: 1, position: 1 }, 1)).toEqual({ section: 2, position: 0 });
    expect(ids(menu)).toEqual([[1], [2], [3], [4]]);
    expect(moveDrinkBy(menu, { section: 1, position: 0 }, -1)).toEqual({ section: 0, position: 1 });
    expect(ids(menu)).toEqual([[1, 2], [], [3], [4]]);
  });

  it('stops at the very top and bottom of the menu', () => {
    const menu = menu3();
    expect(canMoveDrink(menu, { section: 0, position: 0 }, -1)).toBe(false);
    expect(canMoveDrink(menu, { section: 3, position: 0 }, 1)).toBe(false);
    expect(moveDrinkBy(menu, { section: 3, position: 0 }, 1)).toBeNull();
    expect(ids(menu)).toEqual(ids(menu3()));
  });

  it('moves a drink to the end of another section', () => {
    const menu = menu3();
    expect(moveDrinkTo(menu, { section: 0, position: 0 }, 1)).toEqual({ section: 1, position: 2 });
    expect(ids(menu)).toEqual([[], [2, 3, 1], [], [4]]);
    expect(moveDrinkTo(menu, { section: 1, position: 0 }, 1)).toBeNull();
  });
});

describe('moving a drink to an exact place (drag and drop)', () => {
  const twoSections = (): Menu => ({ theme: 'speakeasy', sections: [{ drinks: [1, 2, 3] }, { name: 'B', drinks: [4, 5] }] });

  it('reorders within a section, forwards and back', () => {
    const menu = twoSections();
    expect(moveDrinkToPosition(menu, { section: 0, position: 0 }, { section: 0, position: 2 })).toBe(true);
    expect(menu.sections[0].drinks).toEqual([2, 3, 1]);
    moveDrinkToPosition(menu, { section: 0, position: 2 }, { section: 0, position: 0 });
    expect(menu.sections[0].drinks).toEqual([1, 2, 3]);
  });

  it('moves into another section at the given place', () => {
    const menu = twoSections();
    moveDrinkToPosition(menu, { section: 0, position: 1 }, { section: 1, position: 1 });
    expect(menu.sections[0].drinks).toEqual([1, 3]);
    expect(menu.sections[1]!.drinks).toEqual([4, 2, 5]);
  });

  it('can fill an empty section, and clamps a position past the end', () => {
    const menu = menuWith(1, 2);
    moveDrinkToPosition(menu, { section: 0, position: 0 }, { section: 1, position: 9 });
    expect(menu.sections[0].drinks).toEqual([2]);
    expect(menu.sections[1]!.drinks).toEqual([1]);
  });

  it('does nothing for a drink or section that is not there', () => {
    const menu = twoSections();
    expect(moveDrinkToPosition(menu, { section: 0, position: 5 }, { section: 1, position: 0 })).toBe(false);
    expect(moveDrinkToPosition(menu, { section: 0, position: 0 }, { section: 7, position: 0 })).toBe(false);
    expect(menu).toEqual(twoSections());
  });
});
