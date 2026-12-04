/**
 * Changes to a menu. They modify the menu in place, so they work on Svelte's reactive
 * $state proxies as well as plain objects (which is what the tests use).
 */
import type { DrinkId, Menu } from './menu';

export function hasDrink(menu: Menu, id: DrinkId): boolean {
  return menu.sections.some((s) => s.drinks.includes(id));
}

/** Adds a drink to the end of a section. A drink can only be on a menu once. */
export function addDrink(menu: Menu, sectionIndex: number, id: DrinkId): boolean {
  const section = menu.sections[sectionIndex];
  if (!section || hasDrink(menu, id)) return false;
  section.drinks.push(id);
  return true;
}

export function removeDrink(menu: Menu, sectionIndex: number, position: number): void {
  menu.sections[sectionIndex]?.drinks.splice(position, 1);
}

/** Empty text means "no title", which keeps it out of the link entirely. */
export function setText(menu: Menu, field: 'title' | 'subtitle', value: string): void {
  if (value.trim()) menu[field] = value;
  else delete menu[field];
}

/** True for a menu with nothing in it, which doesn't need a link at all. */
export function isEmptyMenu(menu: Menu): boolean {
  const [only] = menu.sections;
  return !menu.title && !menu.subtitle && menu.sections.length === 1 && only.drinks.length === 0 && !only.name?.trim();
}

// ---------------------------------------------------------------- sections
// All sections are equal: any can be renamed, moved or deleted, but a menu keeps at least one.

/** Adds an empty section at the end and returns its index. */
export function addSection(menu: Menu, name = ''): number {
  return menu.sections.push({ name, drinks: [] }) - 1;
}

export function renameSection(menu: Menu, index: number, name: string): void {
  const section = menu.sections[index];
  if (section) section.name = name;
}

export function canRemoveSection(menu: Menu, index: number): boolean {
  return menu.sections.length > 1 && index >= 0 && index < menu.sections.length;
}

/**
 * Deletes a section. Its drinks aren't lost: they move to the end of the section above,
 * or to the start of the section below when the first section is deleted.
 */
export function removeSection(menu: Menu, index: number): void {
  if (!canRemoveSection(menu, index)) return;
  const [removed] = menu.sections.splice(index, 1);
  const drinks = removed?.drinks ?? [];
  if (index > 0) menu.sections[index - 1]!.drinks.push(...drinks);
  else menu.sections[0].drinks.unshift(...drinks);
}

/** Moves a section up (-1) or down (+1). */
export function moveSection(menu: Menu, index: number, delta: -1 | 1): boolean {
  if (!canMoveSection(menu, index, delta)) return false;
  const [section] = menu.sections.splice(index, 1);
  menu.sections.splice(index + delta, 0, section!);
  return true;
}

export function canMoveSection(menu: Menu, index: number, delta: -1 | 1): boolean {
  const target = index + delta;
  return index >= 0 && index < menu.sections.length && target >= 0 && target < menu.sections.length;
}

// ---------------------------------------------------------------- moving drinks

export interface DrinkPosition {
  section: number;
  position: number;
}

/**
 * Moves a drink one step up (-1) or down (+1) through the whole menu: past the top of a
 * section it goes to the end of the section above, past the bottom to the start of the
 * section below. Returns where it ended up, or null if it can't move that way.
 */
export function moveDrinkBy(menu: Menu, from: DrinkPosition, delta: -1 | 1): DrinkPosition | null {
  const to = stepTarget(menu, from, delta);
  if (!to) return null;
  const [id] = menu.sections[from.section]!.drinks.splice(from.position, 1);
  menu.sections[to.section]!.drinks.splice(to.position, 0, id!);
  return to;
}

export function canMoveDrink(menu: Menu, from: DrinkPosition, delta: -1 | 1): boolean {
  return stepTarget(menu, from, delta) !== null;
}

function stepTarget(menu: Menu, { section, position }: DrinkPosition, delta: -1 | 1): DrinkPosition | null {
  const drinks = menu.sections[section]?.drinks;
  if (!drinks || position < 0 || position >= drinks.length) return null;
  const next = position + delta;
  if (next >= 0 && next < drinks.length) return { section, position: next };
  // Crossing into a neighbouring section (positions are counted after removal).
  const s = section + delta;
  const neighbour = menu.sections[s];
  if (!neighbour) return null;
  return { section: s, position: delta < 0 ? neighbour.drinks.length : 0 };
}

/** Moves a drink to the end of another section. */
export function moveDrinkTo(menu: Menu, from: DrinkPosition, section: number): DrinkPosition | null {
  const target = menu.sections[section];
  if (!target || section === from.section) return null;
  const [id] = menu.sections[from.section]?.drinks.splice(from.position, 1) ?? [];
  if (id === undefined) return null;
  return { section, position: target.drinks.push(id) - 1 };
}

/**
 * Moves a drink to an exact place, in the same section or another one: what a drag and drop
 * does. `to.position` is counted after the drink has been taken out, so it's the index the drink
 * ends up at; it's clamped to the section's length. Returns false if `from` isn't a drink.
 */
export function moveDrinkToPosition(menu: Menu, from: DrinkPosition, to: DrinkPosition): boolean {
  const source = menu.sections[from.section];
  const target = menu.sections[to.section];
  if (!source || !target || from.position < 0 || from.position >= source.drinks.length) return false;
  const [id] = source.drinks.splice(from.position, 1);
  target.drinks.splice(Math.max(0, Math.min(to.position, target.drinks.length)), 0, id!);
  return true;
}
