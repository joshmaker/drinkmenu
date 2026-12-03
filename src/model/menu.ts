/** A drink's permanent id in data/cocktails.json. */
export type DrinkId = number;

/** Themes the app knows how to draw. */
export const THEMES = ['speakeasy', 'speakeasy-light', 'tropical', 'kitsch'] as const;
export type ThemeId = (typeof THEMES)[number];
export const DEFAULT_THEME: ThemeId = 'speakeasy';

export interface Section {
  /**
   * Undefined for the default section at the top of the menu (sections[0]). Every other section
   * has a name, though it may be '' while someone is still typing it.
   */
  name?: string;
  drinks: DrinkId[];
}

export interface Menu {
  title?: string;
  subtitle?: string;
  theme: ThemeId;
  /** sections[0] is always the unnamed default section; the rest are named. */
  sections: [Section, ...Section[]];
}

export function emptyMenu(): Menu {
  return { theme: DEFAULT_THEME, sections: [{ drinks: [] }] };
}

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}
