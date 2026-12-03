<script lang="ts">
  import { onMount } from 'svelte';
  import MenuView from './components/MenuView.svelte';
  import { type DrinkIndex, indexDrinks, loadDrinks } from './data/dataset';
  import { decodeMenu, encodeMenu } from './model/codec';
  import type { Menu } from './model/menu';

  type Link = { status: 'loading' } | { status: 'none' } | { status: 'invalid' } | { status: 'ok'; menu: Menu };

  let drinks = $state<DrinkIndex | null>(null);
  let loadError = $state<string | null>(null);
  let link = $state<Link>({ status: 'loading' });

  loadDrinks()
    .then((d) => (drinks = indexDrinks(d)))
    .catch((e: unknown) => (loadError = e instanceof Error ? e.message : String(e)));

  // Each hash change starts a decode; only the newest one may update the page.
  let latest = 0;
  async function readLink() {
    const run = ++latest;
    const hash = location.hash.slice(1);
    const result: Link = hash
      ? await decodeMenu(hash).then((menu) => (menu ? { status: 'ok', menu } : { status: 'invalid' }))
      : { status: 'none' };
    if (run === latest) link = result;
  }

  onMount(() => {
    readLink();
    addEventListener('hashchange', readLink);
    return () => removeEventListener('hashchange', readLink);
  });

  $effect(() => {
    document.title = link.status === 'ok' && link.menu.title ? link.menu.title : 'Drink Menu';
  });

  /** Until the editor exists (Phase 3), a way to see a menu without hand-crafting a link. */
  async function openSample() {
    if (!drinks) return;
    const all = [...drinks.values()].filter((d) => !d.hidden);
    const pick = (...names: string[]) =>
      names.map((n) => all.find((d) => d.name === n)?.id).filter((id): id is number => id !== undefined);
    location.hash = await encodeMenu({
      title: 'The Velvet Room',
      subtitle: 'Cocktails & Conversation',
      theme: 'speakeasy',
      sections: [
        { drinks: pick('Negroni', 'Daiquiri') },
        { name: 'Stirred', drinks: pick('Manhattan', 'Martinez', 'Boulevardier') },
        { name: 'Shaken', drinks: pick('Last Word', 'Pisco Sour', 'Bramble') },
      ],
    });
  }

  if (import.meta.env.DEV) {
    // Handy for hand-crafting links in the console: location.hash = await drinkmenu.encodeMenu({...})
    Object.assign(window, { drinkmenu: { encodeMenu, decodeMenu } });
  }
</script>

{#if loadError}
  <main class="notice" role="alert">
    <h1>Drink Menu</h1>
    <p>Couldn't load the cocktail list ({loadError}). Try reloading the page.</p>
  </main>
{:else if !drinks || link.status === 'loading'}
  <main class="notice" aria-busy="true"><p>Loading…</p></main>
{:else if link.status === 'ok'}
  <main><MenuView menu={link.menu} {drinks} /></main>
{:else}
  <main class="notice">
    <h1>Drink Menu</h1>
    {#if link.status === 'invalid'}
      <p role="alert">This menu link looks damaged or incomplete. Check that it was copied in full.</p>
    {:else}
      <p>There's no menu in this link yet. The menu editor is coming soon.</p>
    {/if}
    <p><button type="button" onclick={openSample}>Open a sample menu</button></p>
  </main>
{/if}

<style>
  .notice {
    max-width: 40rem;
    margin: 4rem auto;
    padding: 0 1rem;
    text-align: center;
  }
</style>
