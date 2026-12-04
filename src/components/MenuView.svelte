<!--
  The menu as guests see it, and (with `editing`) the same menu with editing controls,
  so the theme preview is always live. Class names here are the contract themes style
  against (see docs/PLAN.md): keep them stable, and add new ones rather than renaming.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import type { Drink, DrinkIndex } from '../data/dataset';
  import type { DrinkSearch } from '../data/search';
  import {
    addDrink,
    addSection,
    canMoveDrink,
    canMoveSection,
    canRemoveSection,
    type DrinkPosition,
    hasDrink,
    moveDrinkBy,
    moveDrinkTo,
    moveDrinkToPosition,
    moveSection,
    removeDrink,
    removeSection,
    renameSection,
    setText,
  } from '../model/edit';
  import type { Menu, Section } from '../model/menu';
  import DrinkItem, { type DrinkControls } from './DrinkItem.svelte';
  import DrinkPicker from './DrinkPicker.svelte';
  import RecipeDialog from './RecipeDialog.svelte';
  import SketchDefs from './SketchDefs.svelte';
  import { sortableDrinks } from './sortDrinks';

  let {
    menu = $bindable(),
    drinks,
    editing = false,
    search = null,
  }: { menu: Menu; drinks: DrinkIndex; editing?: boolean; search?: DrinkSearch | null } = $props();

  let root: HTMLElement;

  // ---- recipe modal (read mode only)
  // Opening pushes a history entry (same URL, so shared links don't change), so Back, or a phone's
  // back gesture, closes the recipe instead of leaving the menu.
  let openDrink = $state<Drink | null>(null);
  /** We added a history entry for the open recipe. */
  let pushed = false;
  /** We called history.back() and its popstate hasn't arrived yet (it can take a while). */
  let goingBack = false;
  /** A drink opened while that back was still under way; opened once it lands. */
  let waiting: Drink | null = null;

  function openRecipe(drink: Drink) {
    if (goingBack) {
      waiting = drink;
      return;
    }
    if (!pushed) {
      history.pushState({ ...(history.state ?? {}), recipe: drink.id }, '');
      pushed = true;
    }
    openDrink = drink;
  }

  /** The dialog has closed itself (×, Esc, backdrop): drop the history entry it added. */
  function onRecipeClosed() {
    openDrink = null;
    if (pushed) {
      pushed = false;
      goingBack = true;
      history.back();
    }
  }

  $effect(() => {
    const onPop = () => {
      if (goingBack) {
        // Our own back from onRecipeClosed: nothing more to close.
        goingBack = false;
        const next = waiting;
        waiting = null;
        if (next) openRecipe(next);
        return;
      }
      pushed = false;
      openDrink = null;
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  });

  // Switching to edit mode closes it.
  $effect(() => {
    if (editing && openDrink) onRecipeClosed();
  });

  // Read mode hides sections with nothing in them; the editor shows them all.
  const sections = $derived(
    menu.sections.map((section, index) => ({ section, index })).filter(({ section }) => editing || section.drinks.length > 0),
  );

  function sectionLabel(section: Section, index: number): string {
    return section.name?.trim() || `Section ${index + 1}`;
  }

  /** After something moves, put keyboard focus back on the same control in its new place. */
  async function refocus(selector: string, fallback?: string) {
    await tick();
    const el = root.querySelector<HTMLElement>(selector);
    if (el && !(el as HTMLButtonElement).disabled) el.focus();
    else if (fallback) root.querySelector<HTMLElement>(fallback)?.focus();
  }

  function drinkControls(id: number, at: DrinkPosition): DrinkControls {
    const move = (delta: -1 | 1) => () => {
      moveDrinkBy(menu, at, delta);
      const control = delta < 0 ? 'up' : 'down';
      refocus(`[data-drink-id="${id}"] [data-control="${control}"]`, `[data-drink-id="${id}"] [data-control="${delta < 0 ? 'down' : 'up'}"]`);
    };
    return {
      remove: () => {
        // The button goes with the drink, so move focus on: to the next drink, else the one
        // before, else the section's search box.
        const list = menu.sections[at.section]!.drinks;
        const neighbour = list[at.position + 1] ?? list[at.position - 1];
        removeDrink(menu, at.section, at.position);
        refocus(
          neighbour !== undefined ? `[data-drink-id="${neighbour}"] [data-control="remove"]` : `[data-section-index="${at.section}"] .picker__input`,
          `[data-section-index="${at.section}"] .picker__input`,
        );
      },
      up: canMoveDrink(menu, at, -1) ? move(-1) : undefined,
      down: canMoveDrink(menu, at, 1) ? move(1) : undefined,
      targets: menu.sections.map((s, index) => ({ index, label: sectionLabel(s, index) })).filter((t) => t.index !== at.section),
      moveTo: (section) => {
        moveDrinkTo(menu, at, section);
        refocus(`[data-drink-id="${id}"] [data-control="move"]`);
      },
    };
  }

  function onMoveSection(index: number, delta: -1 | 1) {
    moveSection(menu, index, delta);
    const to = index + delta;
    refocus(`[data-section-index="${to}"] [data-control="${delta < 0 ? 'up' : 'down'}"]`, `[data-section-index="${to}"] .section__name`);
  }

  // Drag and drop: one handler shared by every section's list.
  const dropDrink = sortableDrinks((from, to) => moveDrinkToPosition(menu, from, to));

  function onRemoveSection(index: number) {
    removeSection(menu, index);
    // Focus the section that took its drinks (the one above, or the new first section).
    const to = Math.max(0, index - 1);
    refocus(`[data-section-index="${to}"] .section__name`);
  }

  function onAddSection() {
    const index = addSection(menu);
    refocus(`[data-section-index="${index}"] .section__name`);
  }
</script>

<article class={['menu', editing && 'menu--editing']} bind:this={root}>
  {#if editing}
    <!-- Every page needs a top-level heading; while editing the title is a text field. -->
    <h1 class="visually-hidden">Editing {menu.title?.trim() || 'your menu'}</h1>
    <header class="menu__header">
      <input
        class="menu__title menu__input"
        aria-label="Menu title"
        placeholder="Menu title (optional)"
        value={menu.title ?? ''}
        oninput={(e) => setText(menu, 'title', e.currentTarget.value)}
      />
      <input
        class="menu__subtitle menu__input"
        aria-label="Menu subtitle"
        placeholder="Subtitle (optional)"
        value={menu.subtitle ?? ''}
        oninput={(e) => setText(menu, 'subtitle', e.currentTarget.value)}
      />
    </header>
  {:else if menu.title || menu.subtitle}
    <header class="menu__header">
      {#if menu.title}<h1 class="menu__title">{menu.title}</h1>{:else}<h1 class="visually-hidden">Drink menu</h1>{/if}
      {#if menu.subtitle}<p class="menu__subtitle">{menu.subtitle}</p>{/if}
    </header>
  {:else}
    <h1 class="visually-hidden">Drink menu</h1>
  {/if}

  {#each sections as { section, index } (index)}
    <section class="section" data-section-index={index}>
      {#if editing}
        <!-- Section names are inputs while editing; keep a heading so the drinks' h3s sit under an h2. -->
        <h2 class="visually-hidden">{sectionLabel(section, index)}</h2>
        <div class="section__edit">
          <input
            class="section__name menu__input"
            aria-label="Section name"
            placeholder="Section name (optional)"
            value={section.name ?? ''}
            oninput={(e) => renameSection(menu, index, e.currentTarget.value)}
          />
          {#if menu.sections.length > 1}
            <div class="section__controls" role="group" aria-label="Arrange {sectionLabel(section, index)}">
              <button type="button" class="ed-icon" data-control="up" aria-label="Move section up" title="Move section up" disabled={!canMoveSection(menu, index, -1)} onclick={() => onMoveSection(index, -1)}>↑</button>
              <button type="button" class="ed-icon" data-control="down" aria-label="Move section down" title="Move section down" disabled={!canMoveSection(menu, index, 1)} onclick={() => onMoveSection(index, 1)}>↓</button>
              <button
                type="button"
                class="ed-button ed-button--danger"
                title={section.drinks.length ? `Delete section (its drinks move to the section ${index > 0 ? 'above' : 'below'})` : 'Delete section'}
                disabled={!canRemoveSection(menu, index)}
                onclick={() => onRemoveSection(index)}>Delete section</button
              >
            </div>
          {/if}
        </div>
      {:else if section.name?.trim()}
        <h2 class="section__name">{section.name}</h2>
      {:else if section.drinks.length}
        <h2 class="visually-hidden">Drinks</h2>
      {/if}

      <!-- While editing, an empty section still gets a list when there are others, so drinks can be dragged into it. -->
      {#if section.drinks.length || (editing && menu.sections.length > 1)}
        <ul class={['section__drinks', !section.drinks.length && 'section__drinks--empty']} {@attach editing ? dropDrink : undefined}>
          {#each section.drinks as id, position (id)}
            {@const drink = drinks.get(id)}
            <DrinkItem
              {id}
              {drink}
              controls={editing ? drinkControls(id, { section: index, position }) : undefined}
              onopen={!editing && drink ? () => openRecipe(drink) : undefined}
            />
          {/each}
        </ul>
      {:else if editing && menu.sections.length === 1}
        <p class="menu__empty">No drinks yet. Search below to add some.</p>
      {/if}

      {#if editing}
        <DrinkPicker
          {search}
          label={menu.sections.length === 1 ? 'Add a drink' : `Add a drink to ${sectionLabel(section, index)}`}
          isOnMenu={(id) => hasDrink(menu, id)}
          onpick={(d) => addDrink(menu, index, d.id)}
        />
      {/if}
    </section>
  {:else}
    <p class="menu__empty">This menu has no drinks yet.</p>
  {/each}

  {#if editing}
    <button type="button" class="ed-button menu__add-section" onclick={onAddSection}>+ Add section</button>
  {/if}
  <SketchDefs />
  <RecipeDialog drink={openDrink} onclose={onRecipeClosed} />
</article>
