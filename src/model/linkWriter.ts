/**
 * Keeps the address bar in step with the menu being edited.
 *
 * Typing changes the menu on every keystroke, so writes wait until editing pauses.
 * `flush()` writes immediately, for when the person leaves edit mode and may share the link.
 * Writes use history.replaceState: the back button isn't flooded with edits, and
 * unlike setting location.hash it doesn't fire `hashchange`, so the app doesn't
 * re-read its own link.
 */
import { encodeMenu } from './codec';
import { isEmptyMenu } from './edit';
import type { Menu } from './menu';

export interface LinkWriter {
  /** Schedule a write of this menu (a plain snapshot, not a reactive proxy). */
  update(menu: Menu): void;
  /** Write any pending menu now; resolves once the address bar is up to date. */
  flush(): Promise<void>;
  cancel(): void;
}

export function createLinkWriter(
  write: (hash: string) => void = (hash) => history.replaceState(history.state, '', hash || location.pathname + location.search),
  delayMs = 300,
): LinkWriter {
  let pending: Menu | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastWrite: Promise<void> = Promise.resolve();

  async function writeNow() {
    clearTimeout(timer);
    timer = undefined;
    const menu = pending;
    pending = null;
    if (!menu) return lastWrite;
    // Chain writes so a slow encode can never land after a newer one.
    lastWrite = lastWrite.then(async () => write(isEmptyMenu(menu) ? '' : '#' + (await encodeMenu(menu))));
    return lastWrite;
  }

  return {
    update(menu) {
      pending = menu;
      clearTimeout(timer);
      timer = setTimeout(writeNow, delayMs);
    },
    flush: writeNow,
    cancel() {
      clearTimeout(timer);
      pending = null;
    },
  };
}
