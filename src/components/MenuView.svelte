<!--
  The menu as guests see it, and (with `editing`) the same menu with editing controls,
  so the theme preview is always live. Class names here are the contract themes style
  against (see docs/PLAN.md): keep them stable, and add new ones rather than renaming.
-->
<script lang="ts">
  import type { DrinkIndex } from '../data/dataset';
  import type { DrinkSearch } from '../data/search';
  import { addDrink, hasDrink, removeDrink, setText } from '../model/edit';
  import type { Menu } from '../model/menu';
  import DrinkItem from './DrinkItem.svelte';
  import DrinkPicker from './DrinkPicker.svelte';

  let {
    menu = $bindable(),
    drinks,
    editing = false,
    search = null,
  }: { menu: Menu; drinks: DrinkIndex; editing?: boolean; search?: DrinkSearch | null } = $props();

  // Read mode hides sections with nothing in them; the editor shows them all.
  const sections = $derived(
    menu.sections.map((section, index) => ({ section, index })).filter(({ section }) => editing || section.drinks.length > 0),
  );
</script>

<article class={['menu', editing && 'menu--editing']}>
  {#if editing}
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
      {#if menu.title}<h1 class="menu__title">{menu.title}</h1>{/if}
      {#if menu.subtitle}<p class="menu__subtitle">{menu.subtitle}</p>{/if}
    </header>
  {/if}

  {#each sections as { section, index } (index)}
    <section class={['section', !section.name && 'section--default']}>
      {#if section.name}<h2 class="section__name">{section.name}</h2>{/if}
      {#if section.drinks.length}
        <ul class="section__drinks">
          {#each section.drinks as id, position (id)}
            <DrinkItem {id} drink={drinks.get(id)} onremove={editing ? () => removeDrink(menu, index, position) : undefined} />
          {/each}
        </ul>
      {:else if editing && !section.name}
        <p class="menu__empty">No drinks yet. Search below to add some.</p>
      {/if}
      {#if editing && index === 0}
        <DrinkPicker {search} isOnMenu={(id) => hasDrink(menu, id)} onpick={(d) => addDrink(menu, 0, d.id)} />
      {/if}
    </section>
  {:else}
    <p class="menu__empty">This menu has no drinks yet.</p>
  {/each}
</article>
