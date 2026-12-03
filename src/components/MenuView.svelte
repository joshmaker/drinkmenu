<!--
  The menu as guests see it. Class names here are the contract themes style against
  (see docs/PLAN.md): keep them stable, and add new ones rather than renaming.
-->
<script lang="ts">
  import type { DrinkIndex } from '../data/dataset';
  import type { Menu } from '../model/menu';
  import DrinkItem from './DrinkItem.svelte';

  let { menu, drinks }: { menu: Menu; drinks: DrinkIndex } = $props();

  // Read mode hides sections with nothing in them; the editor will still show them.
  const sections = $derived(menu.sections.filter((s) => s.drinks.length > 0));
</script>

<article class="menu">
  {#if menu.title || menu.subtitle}
    <header class="menu__header">
      {#if menu.title}<h1 class="menu__title">{menu.title}</h1>{/if}
      {#if menu.subtitle}<p class="menu__subtitle">{menu.subtitle}</p>{/if}
    </header>
  {/if}

  {#each sections as section, i (i)}
    <section class={['section', !section.name && 'section--default']}>
      {#if section.name}<h2 class="section__name">{section.name}</h2>{/if}
      <ul class="section__drinks">
        {#each section.drinks as id, j (j)}
          <DrinkItem {id} drink={drinks.get(id)} />
        {/each}
      </ul>
    </section>
  {:else}
    <p class="menu__empty">This menu has no drinks yet.</p>
  {/each}
</article>
