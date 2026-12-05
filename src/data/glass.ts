/**
 * What a drink looks like, for the themes that sketch it: the glass it's served in, the colour of
 * the drink, and what's on top. All read from the recipe data; the glass is guessed when it isn't given.
 */
import type { Drink } from './dataset';

/** The glass shapes there are drawings for. Several glassware names share one drawing. */
export type GlassKind =
  | 'highball'
  | 'rocks'
  | 'martini'
  | 'coupe'
  | 'nick-and-nora'
  | 'margarita'
  | 'wine'
  | 'flute'
  | 'cordial'
  | 'hurricane'
  | 'mug'
  | 'snifter'
  | 'julep'
  | 'tiki'
  | 'shot';

// Keyed by `normalizeGlassware`, so spelling, hyphens and a trailing "glass" don't matter.
const GLASSES: Record<string, GlassKind> = {
  highball: 'highball',
  collins: 'highball',
  chimney: 'highball',
  'old fashioned': 'rocks',
  'double old fashioned': 'rocks',
  rocks: 'rocks',
  tumbler: 'rocks',
  punch: 'rocks', // a punch cup is drunk over ice; there's no drawing of one
  cocktail: 'martini',
  martini: 'martini',
  coupe: 'coupe',
  'nick and nora': 'nick-and-nora',
  margarita: 'margarita',
  wine: 'wine',
  goblet: 'wine',
  flute: 'flute',
  champagne: 'flute',
  sour: 'cordial',
  cordial: 'cordial',
  'pousse cafe': 'cordial',
  hurricane: 'hurricane',
  pilsner: 'hurricane',
  'footed pilsner': 'hurricane',
  mug: 'mug',
  irish: 'mug',
  'irish coffee': 'mug',
  mule: 'mug',
  'copper mug': 'mug',
  tiki: 'tiki',
  'tiki mug': 'tiki',
  snifter: 'snifter',
  julep: 'julep',
  'julep cup': 'julep',
  shot: 'shot',
};

/** A glassware name reduced to its plain form: "Old-Fashioned glass" and "old fashioned" are the same. */
export function normalizeGlassware(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/ glass(es)?$/, '');
}

/**
 * The recipe's own glass, or else a likely one guessed from the drink's name, ingredients and
 * method, so every drink can be sketched. A third of the recipes don't name a glass.
 */
export function glassKind(drink: Pick<Drink, 'glassware'> & Partial<Pick<Drink, 'name' | 'ingredients' | 'method'>>): GlassKind {
  return (drink.glassware && GLASSES[normalizeGlassware(drink.glassware)]) || guessGlass(drink);
}

// Drink families whose name says how they're served, checked before anything else.
const BY_NAME: [GlassKind, RegExp][] = [
  ['mug', /toddy|\bhot\b|irish coffee/],
  ['julep', /julep/],
  ['highball', /collins|fizz|rickey|cooler|\bbuck\b|mule|highball|swizzle|zombie|mojito|sling|cuba libre|stormy/],
  ['rocks', /mai tai|\bgrog\b|punch|cobbler|smash|old[- ]fashioned|sazerac|negroni|painkiller/],
  ['margarita', /margarita/],
  ['martini', /martini|manhattan|gibson/],
];

function guessGlass(drink: Partial<Pick<Drink, 'name' | 'ingredients' | 'method'>>): GlassKind {
  const name = drink.name?.toLowerCase() ?? '';
  const method = drink.method?.toLowerCase() ?? '';
  const ingredients = (drink.ingredients ?? []).map((i) => i.ingredient.toLowerCase());
  const anyIngredient = (re: RegExp) => ingredients.some((n) => re.test(n));

  for (const [kind, re] of BY_NAME) if (re.test(name)) return kind;
  if (anyIngredient(/^(hot|boiling|warm)\b|\b(black|hot) coffee|^coffee$|^tea$/) || /\b(boiling|hot water|warm)\b/.test(method)) return 'mug';
  if (anyIngredient(/champagne|sparkling|prosecco|\bcava\b|cr[eé]mant/)) return 'flute';
  if (anyIngredient(/soda|tonic|ginger (ale|beer)|\bcola\b|lemonade|\bipa\b|\bbeer\b|lager|seltzer/)) return 'highball';
  if (/over ice|filled with (cracked |crushed |fresh )?ice|add ice|on the rocks|crushed ice|cracked ice|fill (the )?glass/.test(method)) return 'rocks';
  if (/strain/.test(method)) return 'coupe';
  return 'rocks';
}

/** How ice is drawn: none (served up), cubes, a mound of crushed ice, one big rock, or a frozen drink. */
export type Ice = 'none' | 'cubes' | 'crushed' | 'rock' | 'frozen';

const SERVED_ON: Record<string, Ice> = {
  up: 'none',
  neat: 'none',
  'ice cubes': 'cubes',
  ice: 'cubes',
  cubes: 'cubes',
  'on the rocks': 'cubes',
  'crushed ice': 'crushed',
  crushed: 'crushed',
  'cracked ice': 'crushed',
  'pebble ice': 'crushed',
  'big rock': 'rock',
  'large cube': 'rock',
  'big cube': 'rock',
  'large ice cube': 'rock',
  blended: 'frozen',
  frozen: 'frozen',
  'flash blended': 'frozen',
};

/**
 * The ice the recipe says the drink is served on. Recipes that don't say get the old default:
 * cubes in a highball or rocks glass, crushed ice in a julep cup, none anywhere else.
 */
export function drinkIce(drink: Pick<Drink, 'served_on'>, glass: GlassKind): Ice {
  const served = drink.served_on?.toLowerCase().replace(/\s+/g, ' ').trim();
  const ice = served ? SERVED_ON[served] : undefined;
  if (ice) return ice;
  return glass === 'highball' || glass === 'rocks' ? 'cubes' : glass === 'julep' ? 'crushed' : 'none';
}

/** A rough colour for the drink, named so each theme can choose its own shade. */
export type Tint = 'brown' | 'blue' | 'red' | 'green' | 'cream' | 'amber' | 'gold' | 'pale';

// Checked in order: the first that matches any ingredient wins, so a little grenadine
// turns a drink red, but orange juice only matters when nothing stronger is in it.
const TINTS: [Tint, RegExp][] = [
  ['brown', /coffee|kahl[uú]a|\bcola\b|stout|chocolate|^(?!white).*cr[eè]me de cacao|espresso/],
  ['blue', /blue cura[cç]ao/],
  ['red', /grenadine|campari|cranberry|cherry|raspberr|strawberr|sloe|aperol|cassis|tomato|red wine|pomegranate/],
  ['green', /green chartreuse|midori|melon liqueur|^(?!white).*cr[eè]me de menthe|\bmint\b/],
  ['cream', /cream|coconut|\bmilk\b|egg\b|baileys|advocaat/],
  ['amber', /dark rum|demerara rum|jamaica(n)?\b(?![^,]*\bwhite\b)[^,]*\brum|pot still (black|gold)|(?<!lightly )aged rum|\bblack\b[^,]*\brum|black ?strap|navy rum|gold(en)? rum|spiced rum|a[nñ]ejo|reposado|whisk|bourbon|\brye\b|brandy|cognac|scotch|sweet vermouth|italian vermouth|red vermouth|calvados|applejack|amaro|drambuie/],
  ['gold', /pineapple|orange juice|passion|mango|apricot|peach|galliano|yellow chartreuse|banan|grand marnier/],
];

export function drinkTint(drink: Pick<Drink, 'ingredients'>): Tint {
  const names = drink.ingredients.map((i) => i.ingredient.toLowerCase());
  for (const [tint, re] of TINTS) {
    if (names.some((n) => re.test(n))) return tint;
  }
  return 'pale';
}

export type Citrus = 'lemon' | 'lime' | 'orange' | 'grapefruit';

export type Garnish =
  | { kind: 'twist'; citrus: Citrus }
  | { kind: 'wheel'; citrus: Citrus }
  | { kind: 'cherry' }
  | { kind: 'olive' }
  | { kind: 'mint' }
  | { kind: 'nutmeg' }
  | { kind: 'pineapple' };

const CITRUS = /\b(lemon|lime|orange|grapefruit)\b/g;

/**
 * The garnishes worth drawing, from the free-text garnish note. Peels and twists become a
 * curl of peel; wedges, wheels and slices, or just the name of the fruit, a round of fruit.
 * At most one of each kind.
 */
export function drinkGarnishes(drink: Pick<Drink, 'garnish'>): Garnish[] {
  const text = drink.garnish?.toLowerCase() ?? '';
  const out: Garnish[] = [];
  const has = (kind: Garnish['kind']) => out.some((g) => g.kind === kind);

  // Each citrus mention, with the word that follows it ("lemon twist", "orange slice").
  for (const m of text.matchAll(CITRUS)) {
    const citrus = m[1] as Citrus;
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 20);
    const before = text.slice(Math.max(0, m.index - 12), m.index);
    if (/^\s*(twist|peel|zest|spiral)/.test(after) || /(twist|zest|peel) of\s*$/.test(before)) {
      if (!has('twist')) out.push({ kind: 'twist', citrus });
    } else if (/^\s*(wedge|wheel|slice)/.test(after) || /(wedge|wheel|slice) of\s*$/.test(before)) {
      if (!has('wheel')) out.push({ kind: 'wheel', citrus });
    } else if (!/^\s*(juice|oil|bitters|liqueur|cordial)/.test(after) && !has('wheel')) {
      out.push({ kind: 'wheel', citrus }); // just "lime": a piece of the fruit
    }
  }
  if (/cherr/.test(text)) out.push({ kind: 'cherry' });
  if (/olive/.test(text)) out.push({ kind: 'olive' });
  if (/\bmint\b/.test(text)) out.push({ kind: 'mint' });
  if (/nutmeg|cinnamon/.test(text)) out.push({ kind: 'nutmeg' });
  if (/pineapple/.test(text)) out.push({ kind: 'pineapple' });
  return out;
}

export interface GlassLook {
  glass: GlassKind;
  ice: Ice;
  tint: Tint;
  garnishes: Garnish[];
  /** Degrees to tilt the sketch, for themes that want a hand-placed look. */
  tilt: number;
}

const TILTS = [-3, -2, 2, 3] as const;

/**
 * A small tilt that looks random but is fixed for each drink, so a menu looks the same on every
 * visit and the sketches don't jump about while it's being edited.
 */
export function sketchTilt(id: number): number {
  const hash = Math.imul(id, 0x9e3779b1) >>> 0;
  return TILTS[(hash >>> 16) % TILTS.length] ?? 0;
}

/** Everything needed to sketch a drink. */
export function glassLook(drink: Drink): GlassLook {
  const glass = glassKind(drink);
  return { glass, ice: drinkIce(drink, glass), tint: drinkTint(drink), garnishes: drinkGarnishes(drink), tilt: sketchTilt(drink.id) };
}
