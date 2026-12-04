<!--
  "Add a drink" search box: an ARIA combobox with a list of matching drinks.
  Keyboard: ↑/↓ to move, Enter to add, Escape to clear.
-->
<script lang="ts">
  import { type Drink, ingredientLine } from '../data/dataset';
  import type { DrinkSearch } from '../data/search';

  let {
    search,
    isOnMenu,
    onpick,
    label = 'Add a drink',
  }: {
    search: DrinkSearch | null;
    isOnMenu: (id: number) => boolean;
    onpick: (drink: Drink) => void;
    label?: string;
  } = $props();

  const uid = $props.id();
  let query = $state('');
  let active = $state(0);
  let open = $state(false);
  // The last thing added, announced once the list closes.
  let added = $state('');

  const results = $derived(search && open ? search.search(query) : []);
  const showList = $derived(open && query.trim() !== '');

  $effect(() => {
    // New results: start again from the top.
    void results;
    active = 0;
  });

  function pick(drink: Drink | undefined) {
    if (!drink || isOnMenu(drink.id)) return;
    onpick(drink);
    added = `${drink.name} added`;
    query = '';
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      open = true;
      if (results.length) active = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(results[active]);
    } else if (e.key === 'Escape') {
      query = '';
    }
  }
</script>

<div class="picker">
  <label class="picker__label" for="{uid}-input">{label}</label>
  <input
    id="{uid}-input"
    class="picker__input"
    type="search"
    autocomplete="off"
    spellcheck="false"
    placeholder={search ? 'Search by name or ingredient…' : 'Loading search…'}
    disabled={!search}
    role="combobox"
    aria-expanded={showList}
    aria-controls="{uid}-list"
    aria-autocomplete="list"
    aria-activedescendant={showList && results.length ? `${uid}-opt-${active}` : undefined}
    bind:value={query}
    onfocus={() => (open = true)}
    onblur={() => (open = false)}
    oninput={() => {
      open = true;
      added = '';
    }}
    {onkeydown}
  />
  <!-- Says how many drinks match, or what was just added, for screen readers. -->
  <p class="visually-hidden" role="status">
    {#if showList}{results.length ? `${results.length} ${results.length === 1 ? 'drink' : 'drinks'} found` : 'No drinks match'}{:else}{added}{/if}
  </p>
  {#if showList}
    <ul class="picker__results" id="{uid}-list" role="listbox" aria-label="Matching drinks">
      {#each results as drink, i (drink.id)}
        {@const onMenu = isOnMenu(drink.id)}
        <!-- Focus stays in the input; options are chosen by click or the keyboard handler above. -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li
          id="{uid}-opt-{i}"
          class={['picker__option', i === active && 'is-active', onMenu && 'is-on-menu']}
          role="option"
          aria-selected={i === active}
          aria-disabled={onMenu}
          onmousedown={(e) => e.preventDefault()}
          onmousemove={() => (active = i)}
          onclick={() => pick(drink)}
        >
          <span class="picker__name">{drink.name}</span>
          {#if onMenu}<span class="picker__badge">On menu</span>{/if}
          <span class="picker__detail">{ingredientLine(drink)}</span>
          <span class="picker__source">{drink.source || 'Unknown source'}</span>
        </li>
      {:else}
        <li class="picker__none" role="presentation">No drinks match “{query.trim()}”</li>
      {/each}
    </ul>
  {/if}
</div>
