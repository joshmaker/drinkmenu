/**
 * What a drink looks like, for the themes that sketch it: the glass it's served in, the colour of
 * the drink, and what's on top. All read from the recipe data, with null/empty when it doesn't say.
 */
import type { Drink } from './dataset';

/** The glass shapes there are drawings for. Several glassware names share one drawing. */
export type GlassKind =
  | 'highball'
  | 'rocks'
  | 'martini'
  | 'coupe'
  | 'margarita'
  | 'wine'
  | 'flute'
  | 'cordial'
  | 'hurricane'
  | 'mug'
  | 'snifter'
  | 'julep'
  | 'shot';

const GLASSES: Record<string, GlassKind> = {
  highball: 'highball',
  collins: 'highball',
  'old-fashioned': 'rocks',
  tumbler: 'rocks',
  cocktail: 'martini',
  coupe: 'coupe',
  margarita: 'margarita',
  wine: 'wine',
  goblet: 'wine',
  flute: 'flute',
  sour: 'cordial',
  cordial: 'cordial',
  'pousse-café': 'cordial',
  hurricane: 'hurricane',
  pilsner: 'hurricane',
  mug: 'mug',
  'irish coffee': 'mug',
  'copper mug': 'mug',
  snifter: 'snifter',
  'julep cup': 'julep',
  shot: 'shot',
};

export function glassKind(drink: Pick<Drink, 'glassware'>): GlassKind | null {
  return (drink.glassware && GLASSES[drink.glassware.toLowerCase()]) || null;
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
  ['amber', /dark rum|demerara rum|whisk|bourbon|\brye\b|brandy|cognac|scotch|sweet vermouth|italian vermouth|red vermouth|calvados|applejack|amaro|drambuie/],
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
 * curl of peel; wedges, wheels and slices a round of fruit. At most one of each kind.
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
  tint: Tint;
  garnishes: Garnish[];
}

/** Everything needed to sketch a drink, or null if the recipe doesn't say which glass. */
export function glassLook(drink: Drink): GlassLook | null {
  const glass = glassKind(drink);
  if (!glass) return null;
  return { glass, tint: drinkTint(drink), garnishes: drinkGarnishes(drink) };
}
