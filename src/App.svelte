<script lang="ts">
  import { onMount } from 'svelte';
  import MenuView from './components/MenuView.svelte';
  import Toolbar from './components/Toolbar.svelte';
  import { type DrinkIndex, indexDrinks, loadDrinks } from './data/dataset';
  import type { DrinkSearch } from './data/search';
  import { decodeMenu, encodeMenu } from './model/codec';
  import { createLinkWriter } from './model/linkWriter';
  import { emptyMenu, type Menu, type ThemeId } from './model/menu';
  import { loadTheme } from './themes';

  type Page = 'loading' | 'invalid' | 'menu';

  let drinks = $state<DrinkIndex | null>(null);
  let loadError = $state<string | null>(null);
  let page = $state<Page>('loading');
  let menu = $state<Menu>(emptyMenu());
  let editing = $state(false);
  let search = $state<DrinkSearch | null>(null);
  /** The theme whose styles are loaded and showing; lags menu.theme while a new one downloads. */
  let shownTheme = $state<ThemeId | null>(null);

  const linkWriter = createLinkWriter();

  loadDrinks()
    .then((d) => (drinks = indexDrinks(d)))
    .catch((e: unknown) => (loadError = e instanceof Error ? e.message : String(e)));

  // Each hash change starts a decode; only the newest one may update the page.
  let latest = 0;
  async function readLink() {
    const run = ++latest;
    const hash = location.hash.slice(1);
    const decoded = hash ? await decodeMenu(hash) : emptyMenu();
    if (run !== latest) return;
    linkWriter.cancel();
    if (!decoded) {
      page = 'invalid';
      editing = false;
      return;
    }
    menu = decoded;
    page = 'menu';
    // A link with a menu opens for reading; no menu at all means someone is starting one.
    editing = !hash;
  }

  onMount(() => {
    readLink();
    addEventListener('hashchange', readLink);
    return () => removeEventListener('hashchange', readLink);
  });

  // While editing, every change to the menu is written to the address bar.
  // (Only while editing, so just opening a link never rewrites it.)
  $effect(() => {
    if (editing) linkWriter.update($state.snapshot(menu) as Menu);
  });

  // Search code and its index are only needed once someone edits.
  $effect(() => {
    if (editing && drinks && !search) {
      const all = drinks;
      import('./data/search').then((m) => (search = m.createDrinkSearch(all.values())));
    }
  });

  $effect(() => {
    document.title = menu.title || 'Drink Menu';
  });

  // Switch themes only once the new theme's styles have arrived, so the menu never
  // flashes unstyled. (A theme that fails to load falls back to the plain base styles.)
  $effect(() => {
    const theme = menu.theme;
    loadTheme(theme).then(() => {
      if (menu.theme === theme) shownTheme = theme;
    });
  });
  $effect(() => {
    if (shownTheme) document.documentElement.dataset.theme = shownTheme;
  });

  async function copyLink(): Promise<boolean> {
    await linkWriter.flush();
    try {
      await navigator.clipboard.writeText(location.href);
      return true;
    } catch {
      // Clipboard can be blocked (permissions, insecure context): let the person copy it by hand.
      prompt('Copy this link to share your menu:', location.href);
      return false;
    }
  }

  function startNew() {
    menu = emptyMenu();
    page = 'menu';
    editing = true;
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
{:else if !drinks || page === 'loading' || (page === 'menu' && !shownTheme)}
  <main class="notice" aria-busy="true"><p>Loading…</p></main>
{:else if page === 'invalid'}
  <main class="notice">
    <h1>Drink Menu</h1>
    <p role="alert">This menu link looks damaged or incomplete. Check that it was copied in full.</p>
    <p><button type="button" onclick={startNew}>Start a new menu</button></p>
  </main>
{:else}
  <main>
    <MenuView bind:menu {drinks} {editing} {search} />
  </main>
  <Toolbar
    {editing}
    theme={menu.theme}
    onthemechange={(t) => (menu.theme = t)}
    ontoggle={() => (editing = !editing)}
    oncopy={copyLink}
  />
{/if}

<style>
  .notice {
    max-width: 40rem;
    margin: 4rem auto;
    padding: 0 1rem;
    text-align: center;
  }
</style>
