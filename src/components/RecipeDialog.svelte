<!--
  The full recipe for one drink, opened from the menu in read mode. A native <dialog> (showModal),
  so focus stays inside, Esc closes it, the page behind is inert, and focus returns to the drink.

  Like the menu, the class names are a fixed contract that themes restyle: .recipe, .recipe__card,
  .recipe__close, .recipe__header, .recipe__name, .recipe__credit, .recipe__heading,
  .recipe__ingredients, .recipe__amount, .recipe__ingredient, .recipe__note, .recipe__servings,
  .recipe__steps, .recipe__serve, .recipe__video, .recipe__play, .recipe__more, .recipe__source.

  Only what the source says is shown: no directions or glass are made up.
-->
<script lang="ts">
  import type { Drink } from '../data/dataset';
  import {
    creditLine,
    formatAmount,
    loadRecipe,
    type Recipe,
    recipeFromDrink,
    serveLine,
    sourcePage,
    youtubeEmbedUrl,
    youtubeWatchUrl,
  } from '../data/recipe';

  let { drink, onclose }: { drink: Drink | null; onclose: () => void } = $props();

  let dialog: HTMLDialogElement;
  let recipe = $state<Recipe | null>(null);
  let playing = $state(false);

  // Open, load and reset whenever the drink changes.
  $effect(() => {
    const d = drink;
    playing = false;
    if (!d) {
      if (dialog.open) dialog.close();
      recipe = null;
      return;
    }
    if (!dialog.open) dialog.showModal();
    // Hidden drinks have no entry; skip the fetch and use what cocktails.json has.
    recipe = d.hidden ? recipeFromDrink(d) : null;
    if (d.hidden) return;
    let stale = false;
    loadRecipe(d.id).then((r) => {
      if (!stale) recipe = r ?? recipeFromDrink(d);
    });
    return () => {
      stale = true;
    };
  });

  const credit = $derived(creditLine(recipe?.credits));
  const serve = $derived(serveLine(recipe?.glassware));
  const page = $derived(recipe ? sourcePage(recipe) : undefined);
  const video = $derived(recipe?.videos?.[0]);
  const moreVideos = $derived(recipe?.videos?.slice(1) ?? []);
  // Other places the recipe appears (the source's own book page is shown in the source line).
  const seeAlso = $derived((recipe?.refs ?? []).filter((r) => !(r.type === 'book' && r.title === recipe?.source?.name)));

  function close() {
    dialog.close();
  }
</script>

<!-- Clicks on the dialog itself (not its card) are on the backdrop. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class="recipe"
  aria-labelledby="recipe-name"
  onclose={() => {
    // The close event is queued, so it can arrive after the dialog was opened again; ignore it then.
    if (!dialog.open) onclose();
  }}
  onclick={(e) => {
    if (e.target === dialog) close();
  }}
>
  {#if drink}
    <div class="recipe__card">
      <button type="button" class="recipe__close" aria-label="Close recipe" title="Close" onclick={close}>×</button>
      <header class="recipe__header">
        <h2 class="recipe__name" id="recipe-name">{drink.name}</h2>
        {#if credit}<p class="recipe__credit">{credit}</p>{/if}
      </header>

      {#if !recipe}
        <p class="recipe__loading" aria-busy="true">Loading recipe…</p>
      {:else}
        <h3 class="recipe__heading">Ingredients</h3>
        <ul class="recipe__ingredients">
          {#each recipe.ingredients as ing, i (i)}
            {@const amount = formatAmount(ing.amount, ing.unit)}
            <li>
              <span class="recipe__amount">{amount}</span>
              <span class="recipe__ingredient">{ing.name}{#if ing.note}<span class="recipe__note">{`, ${ing.note}`}</span>{/if}</span>
            </li>
          {/each}
        </ul>
        {#if recipe.servings}<p class="recipe__servings">Serves {recipe.servings}.</p>{/if}

        {#if recipe.instructions}
          <h3 class="recipe__heading">Method</h3>
          <ol class="recipe__steps">
            {#each recipe.instructions as step, i (i)}<li>{step}</li>{/each}
          </ol>
        {/if}
        {#if serve}<p class="recipe__serve">{serve}</p>{/if}

        {#if video}
          <div class="recipe__video">
            {#if playing}
              <iframe
                src={youtubeEmbedUrl(video)}
                title="{drink.name} on YouTube"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowfullscreen
                referrerpolicy="strict-origin-when-cross-origin"
              ></iframe>
            {:else}
              <!-- Nothing loads from YouTube until this is pressed. -->
              <button type="button" class="recipe__play" onclick={() => (playing = true)}>
                <span class="recipe__play-icon" aria-hidden="true">▶</span>
                <span>Watch on YouTube{#if video.channel}<small>{video.channel}</small>{/if}</span>
              </button>
            {/if}
          </div>
          {#if moreVideos.length}
            <p class="recipe__more">
              More videos:
              {#each moreVideos as v, i (v.id + i)}{#if i}{', '}{/if}<a href={youtubeWatchUrl(v)} target="_blank" rel="noopener noreferrer"
                  >{v.channel && v.channel !== video.channel ? v.channel : `video ${i + 2}`}</a
                >{/each}
            </p>
          {/if}
        {/if}

        {#if recipe.source}
          <footer class="recipe__source">
            <p>
              From
              {#if recipe.source.link}<a href={recipe.source.link} target="_blank" rel="noopener noreferrer"><cite>{recipe.source.name}</cite></a
                >{:else}<cite>{recipe.source.name}</cite>{/if}{#if page}{`, p. ${page}`}{/if}{#if recipe.source.kind === 'youtube'}{' on YouTube'}{:else if recipe.source.kind === 'podcast'}{' (podcast)'}{/if}
            </p>
            {#if seeAlso.length}
              <p>
                See also:
                {#each seeAlso as r, i (i)}{#if i}{', '}{/if}{#if r.type === 'book'}<cite>{r.title}</cite>{#if r.page}{`, p. ${r.page}`}{/if}{:else}<a href={r.url} target="_blank" rel="noopener noreferrer">{r.type === 'website' ? r.name : r.title}</a>{/if}{/each}
              </p>
            {/if}
          </footer>
        {/if}
      {/if}
    </div>
  {/if}
</dialog>
