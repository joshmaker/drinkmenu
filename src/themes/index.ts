/**
 * Theme registry. Each theme is a stylesheet scoped to `<html data-theme="…">` that restyles the
 * menu's fixed class names (see docs/PLAN.md). A theme's CSS and fonts are a separate download,
 * fetched only when that theme is shown.
 *
 * To add a theme: add its id to THEMES in model/menu.ts, give it a permanent wire code in
 * model/codec.ts, and add an entry here.
 */
import type { ThemeId } from '../model/menu';

interface ThemeInfo {
  label: string;
  /** Loads the theme's stylesheet and fonts. Without one, the plain base styles are used. */
  load?: () => Promise<unknown>;
}

export const THEME_INFO: Record<ThemeId, ThemeInfo> = {
  speakeasy: { label: 'Speakeasy', load: () => import('./speakeasy') },
  'speakeasy-light': { label: 'Speakeasy Light', load: () => import('./speakeasy-light') },
  tropical: { label: 'Tropical', load: () => import('./tropical') },
  kitsch: { label: 'Kitsch', load: () => import('./kitsch') },
};

const loaded = new Map<ThemeId, Promise<unknown>>();

/** Loads a theme's styles (once). Resolves when they're ready, or right away if it has none. */
export function loadTheme(id: ThemeId): Promise<unknown> {
  const load = THEME_INFO[id].load;
  if (!load) return Promise.resolve();
  let pending = loaded.get(id);
  if (!pending) {
    // If the download fails (e.g. offline), forget it so the next attempt retries.
    pending = load().catch((e: unknown) => {
      loaded.delete(id);
      console.warn(`Couldn't load the ${id} theme`, e);
    });
    loaded.set(id, pending);
  }
  return pending;
}
