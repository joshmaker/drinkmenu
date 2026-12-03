<script lang="ts">
  import { loadDrinks, type Drink } from './data/dataset';

  // Phase 1 placeholder: proves the build, the base path and the dataset fetch all work once deployed.
  let drinks = $state<Drink[] | null>(null);
  let error = $state<string | null>(null);

  loadDrinks()
    .then((d) => (drinks = d))
    .catch((e: unknown) => (error = e instanceof Error ? e.message : String(e)));
</script>

<main class="placeholder">
  <h1>Drink Menu</h1>
  {#if error}
    <p role="alert">Couldn't load the cocktail list: {error}</p>
  {:else if drinks}
    <p>{drinks.length} cocktails loaded. The menu builder is coming soon.</p>
  {:else}
    <p>Loading…</p>
  {/if}
</main>

<style>
  .placeholder {
    max-width: 40rem;
    margin: 4rem auto;
    padding: 0 1rem;
    text-align: center;
  }
</style>
