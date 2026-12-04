# Recipe modal: implementation plan

**Status:** built (2026-12-04); the decisions are also recorded in [PLAN.md](PLAN.md). This file keeps the reasoning and the data details.

In read mode, clicking a drink opens a modal with the full recipe: quantities, steps, glass and ice, where the recipe comes from and, when there is one, an embedded YouTube video.

## What the data already has

- `data/source/recipes.json` (built by `merge_recipes.py`) holds **2,736 recipes**. That is one per visible drink in `cocktails.json`. **IBA is already converted** into the same shape there, with its method split into sentences, a guessed glass and a website ref. So there is only one format to deal with, not two.
- `convert_recipes.py` turns record *n* of `recipes.json` into a `cocktails.json` record, and `assign_ids()` sets `id` **in place**. Once IDs are assigned, the script knows which recipe belongs to which ID. No extra matching step is needed.
- Fields in a recipe that `cocktails.json` drops or flattens:
  - ingredient quantities in their **original units** (`{amount: 0.75, unit: "oz"}`; `cocktails.json` converts them to ml)
  - per-ingredient `technique` and `optional`
  - `instructions` as separate steps
  - `preparation` (shaken, stirred, …)
  - `servings`
  - `attributions` (for example "recipe author: Phil Ward")
  - `refs`: **1,568 YouTube refs on 1,338 recipes**, with a `videoId` and often a `start` second; 1,395 book refs with a title and page; website and podcast refs
- Gaps:
  - **592 recipes have no instructions.** For those, show only the ingredient list and, when the glass is known, "Serve in a coupe." **Never write directions the source doesn't give**: no instructions built from `preparation` or `served_on`.
  - **The 663 hidden drinks have no recipe file.** For those, fall back to what `cocktails.json` already has (ingredients in ml plus `method`). They get a "Serve in …" line only when the record has `glassware`.
  - **`glassware` is optional everywhere.** The generator leaves it out when the source names no glass (`detect_glass()` returns `None` instead of a default coupe, and `convert_recipes.py` skips a missing one). Every recipe names one today, but the modal must cope without it. The glass `glass.ts` guesses for the sketch is never shown as text.
- Channel and book names, links and descriptions live in each folder's `_source.json`.

## Decisions (agreed 2026-12-04)

1. **Files: buckets of 100 drinks.** `public/recipes/<floor(id / 100)>.json` holds IDs in that hundred (`27.json` for 2700–2799): about 35 files of roughly 100–150 KB each. Vite copies `public/` into `dist/` unchanged, and the app fetches `${import.meta.env.BASE_URL}recipes/<bucket>.json`. The files aren't content-hashed, but GitHub Pages' 10-minute cache is fine for files that rarely change. A menu's drinks often share a bucket, so after the first click the others are usually already loaded.
2. **Units: the recipe's own.** oz for most books and channels, ml for IBA, with fractions formatted as `¾ oz` and `1½ oz`. A metric/imperial toggle can come later.
3. **Video: click to load.** A themed "▶ Watch on YouTube" panel inserts the `youtube-nocookie.com` iframe (with `?start=` when it's set) only when clicked. The site makes no third-party requests today, and this keeps it that way until someone asks for a video. Show the first video; list any others as plain links ("Also covered in 2 more videos").
4. **Back button closes the modal.** Opening pushes a history entry (same URL, `state: {recipe: id}`), and `popstate` closes the modal. Closing it by other means calls `history.back()`. Read mode never writes the hash, so this doesn't clash with the link writer. The modal is **not** stored in the URL, so shared links stay as they are.
5. **No invented directions.** Show instructions only when the source has them. Otherwise the modal shows the ingredients with quantities ("1 oz rum") and, only when the glass is known, "Serve in a coupe."

## Steps

### 1. Generator (`data/source/convert_recipes.py`, gitignored)

- After `assign_ids()`, group every record that came from `recipes.json` by `floor(id / 100)` and write `public/recipes/<bucket>.json`. First clear the folder so stale files don't linger.
- File shape, kept small and versioned:

  ```jsonc
  {
    "v": 1,
    "recipes": {
      "412": {
        "name": "12 Mile Limit",
        "glassware": "coupe",   // only when known
        "servings": 1,
        "ingredients": [{ "name": "Lemon juice", "amount": 0.5, "unit": "oz", "optional": false, "technique": "top" }],
        "instructions": ["Add all ingredients to a shaker with ice.", "…"],   // only when the source has them
        "credits": [{ "relation": "recipe author", "name": "Phil Ward" }],
        "source": { "name": "Anders Erickson", "kind": "youtube-channel", "link": "https://www.youtube.com/@…" },
        "videos": [{ "id": "6M6Xu_URmPg", "start": 244 }],
        "refs": [{ "type": "book", "title": "Death & Co: Modern Classic Cocktails", "page": 208 }]
      }
    }
  }
  ```

- Leave out `$schema` and empty fields. `preparation` and `served_on` aren't needed: the modal doesn't turn them into text. The garnish stays as the last step, as the source wrote it. Ingredient techniques become a short `note` ("muddled", "to top", "infused with hibiscus").
- Write the JSON compactly (no indent).

### 2. Validation (`data/validate.py`, runs in CI)

- Every visible drink has an entry in its bucket, every entry belongs to a known ID, and every entry is in the right bucket.
- Each bucket parses and has `v`. Each entry has `name` and `ingredients`, any `instructions` are non-empty strings, and every video has an 11-character `id`.

### 3. Loader (`src/data/recipe.ts`)

- `loadRecipe(id, fetchFn = fetch)` returns `Promise<Recipe | null>`: `null` on a 404, an unreadable file or an ID missing from its bucket. It caches one promise per bucket in a `Map`, so reopening a drink, or opening another from the same hundred, is instant.
- `prefetchRecipe(id)` on `pointerenter` / `focus`, so the bucket is usually there before the click lands.
- `recipeFromDrink(drink)` is the fallback built from `cocktails.json`: ml quantities, `method` as one step only when it's non-empty, and `glassware` only when the record has it. It's used for hidden drinks, for a missing entry, or while the fetch is in flight, so the modal opens straight away and fills in.
- Small pure helpers, all with Vitest tests:
  - `formatAmount(0.75, 'oz')` → `¾ oz`
  - `serveLine(recipe)` → "Serve in a coupe.", or nothing when the glass isn't known
  - `youtubeEmbedUrl(video)`

### 4. Making drinks clickable (`DrinkItem.svelte`)

- Only in read mode (no `controls`). Inside the existing `<h3 class="drink__name">`, wrap the name in a `<button class="drink__open">` that inherits all font styles (`all: unset`-style reset in `menu.css`). A `::after { position: absolute; inset: 0 }` makes the whole `.drink` the click target. This adds one element and leaves the fixed classes themes rely on untouched.
- Add a hover/focus affordance in the base styles (cursor and a subtle focus ring); themes can override it.
- Don't make "Unavailable drink" placeholders clickable.

### 5. The modal (`src/components/RecipeDialog.svelte`)

- A native `<dialog>` opened with `showModal()`. That gives focus trapping, Esc to close, `::backdrop` and inert background for free. Close it with a × button and with a click on the backdrop.
- One instance in `MenuView` (or `App`), driven by `openRecipeId: number | null`.
- Fixed markup, so themes can restyle it the same way as the menu: `.recipe`, `.recipe__header`, `.recipe__name`, `.recipe__serve` ("Serve in a coupe.", only when the glass is known), `.recipe__ingredients` (a `<ul>` with `.recipe__amount` and `.recipe__ingredient`), `.recipe__steps` (an `<ol>`), `.recipe__garnish`, `.recipe__video`, `.recipe__source`. Optionally a `GlassSketch` in `.recipe__glass`.
- **Video facade:** a `<button class="recipe__video-play">` that swaps in the iframe (16:9, `loading="lazy"`, `allow="encrypted-media; picture-in-picture"`, `allowfullscreen`).
- **Source line:** "From *Death & Co: Modern Classic Cocktails*, p. 208 · recipe by Phil Ward", or "From Anders Erickson on YouTube", linked when `_source.json` has a link.
- Phones: a full-screen sheet below `30rem` that scrolls inside the dialog. Lock `body` scroll while it's open.

### 6. Styling

- `src/styles/recipe.css` in the `base` layer: neutral, readable defaults that use the theme's `--bg` / `--ink`, so all four themes work on day one.
- Then a short block per theme (scoped and inside `@layer theme`, as usual):
  - Speakeasy: gold rule and Deco corners on the card
  - Tropical: aged paper texture
  - Kitsch: flat colour block header
- `@media print`: hide the dialog (printing a menu shouldn't print an open recipe).

### 7. Tests and checks

- **Vitest:**
  - loader: cache, 404 → fallback, hidden drink → fallback
  - formatters
  - no steps and no "Serve in" line when the source has no instructions or glass
  - YouTube URL with and without `start`
  - a component test that drinks are clickable in read mode and not in edit mode
- **Browser check (per CLAUDE.md):** every theme at 1280px and 375px. Check:
  - a drink with a video, one without instructions, a hidden drink, an IBA drink, and a recipe with `glassware` removed by hand (no "Serve in" line)
  - keyboard only: Tab to a drink, Enter opens it, Esc closes it and focus returns to the drink
  - the back gesture closes the modal
  - Firefox
- `npm run validate-data`, `check`, `test`, `build`.

### 8. Docs

- PLAN.md: add the recipe files to "Dataset findings" and "Layout", record decisions 1–5, and move "full recipe view" from the backlog to a phase.
- CLAUDE.md:
  - `public/recipes/` is generated (like `cocktails.json`), in buckets of 100 IDs
  - the modal never invents directions or a glass
  - the `.recipe__*` classes join the fixed markup list
  - "every theme needs" gains "a look for the recipe modal"

## Later (not in this change)

- Drop `method` from `cocktails.json` to cut ~340 KB raw from the startup download. The recipe files would then be the only place for full instructions. It needs a `method` for hidden drinks first, and a check that `glass.ts` no longer needs it (every visible drink names its glass now).
- A metric/imperial toggle.
- A "Show recipe" link for shared menus that want guests to see a single drink (`#…` plus a drink ID). That needs a URL-format decision, so leave it out until there's a reason.
