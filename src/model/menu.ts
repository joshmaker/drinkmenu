/** A drink's permanent id in data/cocktails.json. */
export type DrinkId = number;

/** Themes the app knows how to draw. */
export const THEMES = ['speakeasy', 'speakeasy-light', 'tropical', 'kitsch'] as const;
export type ThemeId = (typeof THEMES)[number];
export const DEFAULT_THEME: ThemeId = 'speakeasy';

export interface Section {
  /** The section's heading. Undefined or blank means the section has no heading. */
  name?: string;
  drinks: DrinkId[];
}

export interface Menu {
  title?: string;
  subtitle?: string;
  theme: ThemeId;
  /** Every section works the same way; a menu always has at least one. */
  sections: [Section, ...Section[]];
}

export function emptyMenu(): Menu {
  return { theme: DEFAULT_THEME, sections: [{ drinks: [] }] };
}

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}
