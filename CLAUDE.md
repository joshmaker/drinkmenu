# Drink Menu

A static site that builds shareable cocktail menus. There's no backend: the whole menu (title, subtitle, theme, sections, drink IDs) is compressed into the URL hash, and drinks are looked up by ID in `data/cocktails.json`. Live at https://joshmaker.github.io/drinkmenu/, deployed by GitHub Actions on every push to `main`.

The design plan, with decisions, URL format and phase status, is in [docs/PLAN.md](docs/PLAN.md). Keep it up to date when something it describes changes.

## Commands

```bash
npm run dev            # Vite dev server on :5173
npm test               # Vitest
npm run check          # svelte-check (types)
npm run build          # static build into dist/
npm run validate-data  # python3 data/validate.py
```

CI runs validate-data, check, test and build; all must pass before a deploy.

## Stack

Vite + Svelte 5 + TypeScript, Fuse.js for search, Fontsource for self-hosted fonts. No CSS framework. URL compression uses the browser's own `CompressionStream('deflate-raw')` plus base64url.

## Rules that protect shared links

Old links must keep working forever.

- **Drink IDs are permanent.** Never renumber, reuse or delete one. A recipe that drops out stays in the file with `"hidden": true`; it still renders on old menus but is left out of search. `data/validate.py` fails if an ID disappears or repeats.
- **Theme wire codes are permanent.** They live in `THEME_CODES` in `src/model/codec.ts`: `sp`, `sl`, `tr`, `ki`. Never change or reuse one.
- **URL format versions keep their decoders.** The hash starts with a version character (`1` today). A new format adds a new version alongside the old one. The codec tests hold the fixtures that prove old links still decode.
- Unknown drink IDs render an "Unavailable drink" placeholder instead of failing.

## Data

- `data/cocktails.json` is generated and committed. Its fields are listed in PLAN.md.
- Ingredient names are lowercase except proper nouns; `ingredientLine()` capitalises the first word.
- The generator scripts and raw sources live in `data/source/`, which is gitignored on purpose: don't commit them. `assign_ids.py` carries IDs over from the previous `cocktails.json`.
- The dataset is fetched whole at startup as a hashed asset (`?url` import in `src/data/dataset.ts`).
- Full recipes for the recipe modal are generated and committed too, in `public/recipes/<floor(id / 100)>.json`. `data/source/recipe_files.py` writes them, and `convert_recipes.py` calls it. `validate.py` checks that every visible drink has an entry.
- **The recipe modal never makes anything up.** It shows directions only when the source gives them, and "Serve in …" only when the glass is known. `glassware` is optional in every data file. Don't fill it with a guess; `glass.ts`'s guess is only for the sketch.

## Code layout

- `src/model/`: the `Menu` type, URL codec, edit operations and the debounced writer that puts the menu into the address bar (`history.replaceState`).
- `src/data/`: dataset loading, search (hidden drinks are excluded) and `glass.ts`. `glass.ts` picks each drink's glass, guessing from the name, ingredients and method when `glassware` is missing. It also picks the drink's tint, its garnishes and a stable per-drink tilt.
- `src/components/`:
  - `MenuView` renders the menu, with editing controls in edit mode.
  - `DrinkItem`, `DrinkPicker` (search) and `Toolbar`.
  - `RecipeDialog`: the recipe modal, a native `<dialog>` opened from a drink in read mode. `MenuView` pushes a history entry when it opens, so Back closes it. `src/data/recipe.ts` loads the files and formats amounts, the "Serve in" line and the credits.
  - `sortDrinks.ts`: drag and drop for drinks in edit mode (SortableJS). SortableJS moves list items itself, so on drop it puts the item back and changes the menu instead (`moveDrinkToPosition`), letting Svelte redraw.
  - `GlassSketch` draws the SVG glass; `SketchDefs` holds the shared SVG filters and masks (`dm-wash`, `dm-paint`, `dm-line`, `dm-ink`, `dm-press`, `dm-shade`, `dm-hatch`).
- `src/styles/`: `base.css`, `menu.css` (plain layout), `sketch.css` (default sketch look), `recipe.css` (the recipe modal and the drink's open button) and `editor.css`.
- `src/themes/`: `index.ts` is the registry. There's one folder per theme, with an `index.ts` that imports its fonts and its CSS.

## Themes

Speakeasy (dark gold Art Deco), Speakeasy Light (Speakeasy's file with light colours), Tropical (an aged 1940s tiki card) and Kitsch (a 1960s cover/poster look).

- **Markup is fixed; themes only restyle it** (the CSS Zen Garden approach). The classes are `.menu`, `.menu__header`, `.menu__title`, `.menu__subtitle`, `.section`, `.section__name`, `.drink`, `.drink__name`, `.drink__ingredients` and `.drink__glass`. The glass is an SVG with `data-glass` and `data-tint`, hidden unless a theme shows it. In read mode the drink name holds a `.drink__open` button.
- **The recipe modal has fixed classes too:** `.recipe` (the dialog), `.recipe__card`, `.recipe__close`, `.recipe__header`, `.recipe__name`, `.recipe__credit`, `.recipe__heading`, `.recipe__ingredients`, `.recipe__amount`, `.recipe__ingredient`, `.recipe__note`, `.recipe__servings`, `.recipe__steps`, `.recipe__serve`, `.recipe__video`, `.recipe__play`, `.recipe__more` and `.recipe__source`. A theme can set `--recipe-bg`, `--recipe-ink`, `--recipe-accent`, `--recipe-font` and `--recipe-display` on `.recipe`.
- **Edit mode:** `.menu` gets `.menu--editing`. The title, subtitle and section names become `<input>`s with the same classes, so a theme must look right with inputs too: inputs can't wrap, so long titles need to fit on phones. Effects that would make typing hard (letterpress, wear masks) are turned off while editing.
- **Scoping:**
  - Every rule is scoped by `[data-theme='…']`, or `[data-theme^='speakeasy']` for the Speakeasy family.
  - Every rule sits inside `@layer theme`. The layer order is `reset, base, theme, editor`, and unlayered styles beat layered ones.
  - Theme variables get a prefix (`--sp-`, `--tr-`, `--kt-`).
- **Toolbar accent:** set `--theme-accent` and `--theme-accent-ink` to colour the editing toolbar's primary button.
- **Ornaments** are inline SVG data URIs in CSS variables, with no image files. Escape `#` as `%23` and use single quotes inside.
- **Adding a theme:**
  1. Add its ID to `THEMES` in `src/model/menu.ts`.
  2. Give it a new permanent code in `codec.ts` and add a round-trip test in `codec.test.ts`.
  3. Register it in `src/themes/index.ts`.
  4. Create its folder, with `index.ts` (font imports) and the CSS. Install fonts with `npm install @fontsource/<font>` and import only the weights it uses.
- **Every theme needs:**
  - a mobile layout (the usual breakpoints are `max-width: 30rem` for phones and `min-width: 46rem` for two drink columns)
  - print rules
  - a look for drinks with and without glasses
  - a look for the recipe modal, at desktop and phone width

## Checking visual changes

- Look at every theme change in a browser at desktop width (about 1280px) and at phone width (375px), in both read and edit mode.
- Also check Firefox: it has rejected CSS that Chrome accepts. For example, it treats three-value positions in `mask` as invalid, so use the two- or four-value forms.
- Then run tests, check and build.

## Working agreements

- Commit only when asked ("Commit what we have so far"). Work goes straight onto `main`; there are no feature branches or PRs.
- Don't push unless asked; a push to `main` deploys.
- Keep commit messages descriptive: a short summary line, then what changed and why.
