<script lang="ts" module>
  /** Editing controls for one drink; absent in read mode. Missing up/down means "can't move that way". */
  export interface DrinkControls {
    remove: () => void;
    up?: () => void;
    down?: () => void;
    /** Other sections this drink could move to. */
    targets: { index: number; label: string }[];
    moveTo: (section: number) => void;
  }
</script>

<script lang="ts">
  import { type Drink, ingredientLine } from '../data/dataset';
  import { glassLook } from '../data/glass';
  import { prefetchRecipe } from '../data/recipe';
  import GlassSketch from './GlassSketch.svelte';

  let {
    id,
    drink,
    controls,
    onopen,
  }: {
    id: number;
    drink: Drink | undefined;
    controls?: DrinkControls;
    /** Read mode only: opens the drink's recipe. Its button covers the whole drink. */
    onopen?: () => void;
  } = $props();

  const prefetch = () => {
    if (drink && !drink.hidden) prefetchRecipe(id);
  };

  const name = $derived(drink?.name ?? 'unavailable drink');
  const look = $derived(drink ? glassLook(drink) : null);
</script>

<li class={['drink', !drink && 'drink--missing', drink && onopen && 'drink--openable']} data-drink-id={id}>
  {#if drink}
    <h3 class="drink__name">
      {#if onopen}
        <button type="button" class="drink__open" aria-haspopup="dialog" onclick={onopen} onpointerenter={prefetch} onfocus={prefetch}>{drink.name}</button>
      {:else}
        {drink.name}
      {/if}
    </h3>
    <p class="drink__ingredients">{ingredientLine(drink)}</p>
    {#if look}<GlassSketch {look} />{/if}
  {:else}
    <!-- An id this build doesn't know: most likely a link made with newer data. -->
    <p class="drink__name">Unavailable drink</p>
  {/if}

  {#if controls}
    <div class="drink__controls" role="group" aria-label="Arrange {name}">
      <!-- A cue that the drink can be dragged (the whole drink is the drag target). Keyboard users have the buttons. -->
      <span class="drink__grip" aria-hidden="true" title="Drag to move">⠿</span>
      <button type="button" class="ed-icon" data-control="up" aria-label="Move {name} up" title="Move up" disabled={!controls.up} onclick={controls.up}>↑</button>
      <button type="button" class="ed-icon" data-control="down" aria-label="Move {name} down" title="Move down" disabled={!controls.down} onclick={controls.down}>↓</button>
      {#if controls.targets.length}
        <select
          class="ed-select"
          data-control="move"
          aria-label="Move {name} to section"
          onchange={(e) => {
            const value = e.currentTarget.value;
            e.currentTarget.value = '';
            if (value) controls.moveTo(Number(value));
          }}
        >
          <option value="">Move to…</option>
          {#each controls.targets as t (t.index)}
            <option value={t.index}>{t.label}</option>
          {/each}
        </select>
      {/if}
      <button type="button" class="ed-icon ed-icon--danger" data-control="remove" aria-label="Remove {name}" title="Remove" onclick={controls.remove}>×</button>
    </div>
  {/if}
</li>
