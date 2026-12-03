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
  return !menu.title && !menu.subtitle && menu.sections.every((s) => s.drinks.length === 0 && !s.name);
}
