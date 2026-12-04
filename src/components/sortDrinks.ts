/**
 * Drag and drop for the drinks in edit mode, using SortableJS: within a section and between
 * sections, with a mouse or (after a short press) a finger. Attach to each section's drink list.
 *
 * SortableJS moves list items around the page while dragging, but the page belongs to Svelte.
 * So when a drag ends the item is put back where it started, and the menu itself is changed
 * instead (through `ondrop`); Svelte then redraws the lists from the menu as usual.
 *
 * The library is only downloaded the first time edit mode shows a list. The ↑/↓ buttons and
 * the "Move to…" menu remain the way to move drinks from the keyboard.
 */
import type { Attachment } from 'svelte/attachments';
import type Sortable from 'sortablejs';
import type { DrinkPosition } from '../model/edit';

export function sortableDrinks(ondrop: (from: DrinkPosition, to: DrinkPosition) => void): Attachment<HTMLElement> {
  return (list) => {
    let sortable: Sortable | undefined;
    let gone = false;

    void import('sortablejs').then(({ default: Sortable }) => {
      if (gone) return;
      let home: { parent: Node; next: Node | null } | null = null;

      sortable = Sortable.create(list, {
        group: 'drinks',
        draggable: '.drink',
        // Leave the editing controls clickable.
        filter: 'button, select, input, a',
        preventOnFilter: false,
        // On touch screens a drag starts after a short press, so swiping still scrolls the page.
        delay: 220,
        delayOnTouchOnly: true,
        animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150,
        ghostClass: 'drink--ghost',
        chosenClass: 'drink--chosen',
        dragClass: 'drink--dragging',
        onStart: (e) => {
          home = { parent: e.item.parentNode!, next: e.item.nextSibling };
          document.documentElement.classList.add('is-dragging-drink');
        },
        onEnd: (e) => {
          document.documentElement.classList.remove('is-dragging-drink');
          if (home) home.parent.insertBefore(e.item, home.next);
          home = null;
          const from = { section: sectionOf(e.from), position: e.oldDraggableIndex ?? -1 };
          const to = { section: sectionOf(e.to), position: e.newDraggableIndex ?? -1 };
          if (from.position < 0 || to.position < 0) return;
          if (from.section !== to.section || from.position !== to.position) ondrop(from, to);
        },
      });
    });

    return () => {
      gone = true;
      sortable?.destroy();
    };
  };
}

function sectionOf(list: HTMLElement): number {
  return Number(list.closest<HTMLElement>('[data-section-index]')?.dataset.sectionIndex ?? -1);
}
