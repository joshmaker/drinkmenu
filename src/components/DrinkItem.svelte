<script lang="ts">
  import { type Drink, menuIngredients } from '../data/dataset';

  let { id, drink, onremove }: { id: number; drink: Drink | undefined; onremove?: () => void } = $props();
</script>

{#if drink}
  <li class="drink">
    <h3 class="drink__name">{drink.name}</h3>
    <p class="drink__ingredients">{menuIngredients(drink).join(', ')}</p>
    {#if onremove}
      <button type="button" class="drink__remove" aria-label="Remove {drink.name}" title="Remove" onclick={onremove}>×</button>
    {/if}
  </li>
{:else}
  <!-- An id this build doesn't know: most likely a link made with newer data. -->
  <li class="drink drink--missing" data-drink-id={id}>
    <p class="drink__name">Unavailable drink</p>
    {#if onremove}
      <button type="button" class="drink__remove" aria-label="Remove unavailable drink" title="Remove" onclick={onremove}>×</button>
    {/if}
  </li>
{/if}
