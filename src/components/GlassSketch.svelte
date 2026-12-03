<!--
  A small watercolour-style sketch of a drink in its glass: a wash of colour for the drink, a fine
  wobbly ink line for the glass, and the garnish on top. Decorative only (aria-hidden); hidden
  unless a theme shows `.drink__glass`. The paint and pen effects are the shared SVG filters in
  SketchDefs.svelte.

  Drawn on a 60 × 90 grid with the table at y = 86, then cropped at the top to what's drawn.
-->
<script lang="ts" module>
  import type { Citrus, GlassKind, GlassLook } from '../data/glass';

  interface GlassSpec {
    /** The inside of the glass, closed: outlined, and used to clip the drink. */
    bowl: string;
    /** Stem, foot, handle and other lines that aren't part of the bowl. */
    extras?: string;
    /** Rim height and its left and right ends, where garnishes hang. */
    rim: [y: number, left: number, right: number];
    /** Where the drink's surface and the bottom of the drink (top of a thick base) sit. */
    fill: [top: number, bottom: number];
    straw?: boolean;
    ice?: boolean;
    salt?: boolean;
    bubbles?: boolean;
    /** Metal, not glass: shown solid, with crushed ice heaped above the rim instead of a drink. */
    metal?: boolean;
  }

  const STEM = (top: number) => `M30 ${top}L30 84M19 86Q30 81.5 41 86`;

  const SPECS: Record<GlassKind, GlassSpec> = {
    highball: { bowl: 'M16 22L18 86L42 86L44 22Z', extras: 'M18.3 81.5L41.7 81.5', rim: [22, 16, 44], fill: [31, 81.5], straw: true, ice: true },
    rocks: { bowl: 'M13 50L15 86L45 86L47 50Z', extras: 'M15.3 80L44.7 80', rim: [50, 13, 47], fill: [58, 80], ice: true },
    martini: { bowl: 'M7 30L30 58L53 30Z', extras: STEM(58), rim: [30, 7, 53], fill: [35, 58] },
    coupe: { bowl: 'M8 40Q9 61 30 61Q51 61 52 40Z', extras: STEM(61), rim: [40, 8, 52], fill: [44, 61] },
    margarita: {
      bowl: 'M5 30Q7 43 19 44Q22.5 44.5 23.5 48Q25 57 30 57Q35 57 36.5 48Q37.5 44.5 41 44Q53 43 55 30Z',
      extras: STEM(57),
      rim: [30, 5, 55],
      fill: [34, 57],
      salt: true,
    },
    wine: { bowl: 'M15 22Q12 52 30 55Q48 52 45 22Z', extras: STEM(55), rim: [22, 15, 45], fill: [38, 55] },
    flute: { bowl: 'M21 12Q19 52 30 58Q41 52 39 12Z', extras: STEM(58), rim: [12, 21, 39], fill: [20, 58], bubbles: true },
    cordial: { bowl: 'M19 46Q20 64 30 65Q40 64 41 46Z', extras: STEM(65), rim: [46, 19, 41], fill: [50, 65] },
    hurricane: {
      bowl: 'M16 14C11 34 27 44 22 56C17 68 19 76 30 77C41 76 43 68 38 56C33 44 49 34 44 14Z',
      extras: 'M30 77L30 83M20 86Q30 82 40 86',
      rim: [14, 16, 44],
      fill: [23, 77],
      straw: true,
    },
    mug: {
      bowl: 'M13 32L13.5 86L42.5 86L43 32Z',
      extras: 'M43 40C53 40 53 70 42.8 70M43 45.5C48 46.5 48 63.5 42.9 64.5M13.5 81L42.5 81',
      rim: [32, 13, 43],
      fill: [38, 81],
    },
    snifter: { bowl: 'M20 32C9 46 11 68 30 68C49 68 51 46 40 32Z', extras: 'M30 68L30 82M21 86Q30 82.5 39 86', rim: [32, 20, 40], fill: [54, 68] },
    julep: { bowl: 'M16 36L18 86L42 86L44 36Z', rim: [36, 16, 44], fill: [36, 86], metal: true },
    shot: { bowl: 'M21 62L23 86L37 86L39 62Z', extras: 'M22.6 81L37.4 81', rim: [62, 21, 39], fill: [68, 81] },
  };

  const CITRUS: Record<Citrus, string> = {
    lemon: '#e9c93f',
    lime: '#9fbf3f',
    orange: '#e8922a',
    grapefruit: '#e5755a',
  };
</script>

<script lang="ts">
  let { look }: { look: GlassLook } = $props();

  const uid = $props.id();
  const spec = $derived(SPECS[look.glass]);
  const [rimY, rimL, rimR] = $derived(spec.rim);
  const [top, bottom] = $derived(spec.fill);
  const stemmed = $derived(spec.extras?.startsWith('M30') ?? false);
  const has = (kind: string) => look.garnishes.some((g) => g.kind === kind);
  const citrusOf = (kind: 'twist' | 'wheel') => {
    const g = look.garnishes.find((x) => x.kind === kind);
    return g && 'citrus' in g ? CITRUS[g.citrus] : undefined;
  };
  const twist = $derived(citrusOf('twist'));
  const wheel = $derived(citrusOf('wheel'));
  // Cherries and olives sit on a pick in stemmed glasses, or float on top in the others.
  const pick = $derived(stemmed && (has('cherry') || has('olive')));
  const fruitAt = $derived<[number, number]>(pick ? [35, top + 2] : [26, top - 1.5]);

  // Crop the picture to what's drawn, so a short glass isn't sitting under empty sky and the
  // sketch's box centres on the drawing. All glasses keep the same scale (the width is fixed).
  const reach = $derived(
    Math.max(
      2,
      spec.straw ? 17 : 0,
      has('pineapple') ? 21 : 0,
      has('mint') ? 20 : 0,
      spec.metal ? 15 : 0,
      pick ? 13 : 0,
      has('cherry') && !pick ? 9 : 0,
      wheel ? 7.5 : 0,
      twist ? 4 : 0,
    ),
  );
  const viewTop = $derived(Math.max(0, rimY - reach));
</script>

<svg class="drink__glass" data-glass={look.glass} data-tint={look.tint} style="--sketch-tilt: {look.tilt}deg" viewBox="0 {viewTop} 60 {89 - viewTop}" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="{uid}-bowl"><path d={spec.bowl} /></clipPath>
  </defs>

  <!-- behind the glass: a straw and a pick lean in from outside -->
  {#if spec.straw}
    <path d="M33 {bottom - 2}L{rimR - 1} {rimY - 16}" class="glass__straw" />
  {/if}
  {#if pick}
    <path d="M{fruitAt[0] - 4} {top + 9}L{rimR - 4} {rimY - 12}" class="glass__pick" />
  {/if}

  <!-- the glass itself and the drink in it -->
  <path d={spec.bowl} class={spec.metal ? 'glass__metal' : 'glass__body'} />
  {#if !spec.metal}
    <g class="glass__wash" clip-path="url(#{uid}-bowl)">
      <rect x="0" y={top} width="60" height={bottom - top} class="glass__liquid" />
      <ellipse cx="30" cy={top} rx="30" ry="1.6" class="glass__surface" />
    </g>
  {/if}

  {#if spec.ice}
    <g clip-path="url(#{uid}-bowl)" class="glass__ice">
      <rect x="21" y={top + 1} width="9" height="9" rx="1.5" transform="rotate(-12 25 {top + 5})" />
      <rect x="30" y={top + 3} width="9" height="9" rx="1.5" transform="rotate(9 34 {top + 7})" />
      {#if bottom - top > 30}
        <rect x="23" y={top + 14} width="9" height="9" rx="1.5" transform="rotate(6 27 {top + 18})" />
        <rect x="27" y={top + 28} width="9" height="9" rx="1.5" transform="rotate(-8 31 {top + 32})" />
      {/if}
    </g>
  {/if}
  {#if spec.bubbles}
    <g class="glass__bubbles">
      <circle cx="28" cy={top + 10} r="0.8" /><circle cx="31" cy={top + 17} r="0.7" />
      <circle cx="29" cy={top + 24} r="0.9" /><circle cx="32" cy={top + 30} r="0.6" />
      <circle cx="30" cy={top + 6} r="0.6" />
    </g>
  {/if}

  <!-- a glint down the left side of the glass -->
  {#if !spec.metal}
    <rect x={rimL + 2.5} y={rimY + 3} width="1.8" height={bottom - rimY - 8} rx="0.9" class="glass__glint" clip-path="url(#{uid}-bowl)" />
  {:else}
    <rect x={rimL + 4} y={rimY + 2} width="3" height="46" rx="1.5" class="glass__glint" clip-path="url(#{uid}-bowl)" />
    <path d="M{rimL - 1} {rimY + 1}C{rimL} {rimY - 10} 24 {rimY - 13} 30 {rimY - 12}C37 {rimY - 14} {rimR + 1} {rimY - 9} {rimR + 1} {rimY + 1}Z" class="glass__crushed" />
  {/if}

  <!-- the ink line -->
  <g class="glass__ink">
    <path d={spec.bowl} />
    {#if spec.extras}<path d={spec.extras} />{/if}
  </g>

  {#if spec.salt}
    <path d="M{rimL + 1} {rimY - 0.6}h3m3 -0.3h2.5m3 0.2h3m3 -0.2h2.5m3 0.3h3m3 -0.3h2.5m3 0.2h3m3 -0.1h2.5" class="glass__salt" />
  {/if}

  <!-- garnishes -->
  {#if wheel}
    <g transform="translate({rimR - 2} {rimY})">
      <circle r="6.5" fill={wheel} class="garnish__fruit" />
      <circle r="5" class="garnish__pith" />
      <path d="M0 -5V5M-5 0H5M-3.5 -3.5L3.5 3.5M-3.5 3.5L3.5 -3.5" class="garnish__segments" />
    </g>
  {/if}
  {#if twist}
    <path
      d="M{rimL + 2} {rimY - 0.5}c-2 -2.5 -5.5 -0.5 -4.5 2.5s3.5 3 1.5 6s-4.5 3 -2.5 6.5"
      stroke={twist}
      class="garnish__twist"
    />
  {/if}
  {#if has('pineapple')}
    <g transform="translate({rimR - 3} {rimY - 2})">
      <path d="M-2 -9C1 -12 3 -14 4 -18M0 -9C2 -11 6 -12 8 -15M-3 -9C-4 -12 -3 -15 -1 -17" class="garnish__leaf-line" />
      <path d="M-6 -9L6 -9L0 8Z" fill="#e7c24a" class="garnish__fruit" />
    </g>
  {/if}
  {#if has('mint')}
    <g transform="translate({rimL + 9} {rimY - 3})" class="garnish__mint">
      <path d="M0 4C-1 -2 0 -6 1 -10" class="garnish__leaf-line" />
      <ellipse cx="-3" cy="-6" rx="2.2" ry="4" transform="rotate(-35 -3 -6)" />
      <ellipse cx="3.5" cy="-8" rx="2.2" ry="4" transform="rotate(30 3.5 -8)" />
      <ellipse cx="-1" cy="-12" rx="1.8" ry="3.4" transform="rotate(-5 -1 -12)" />
      <ellipse cx="4" cy="-2" rx="2" ry="3.6" transform="rotate(55 4 -2)" />
    </g>
  {/if}
  {#if has('cherry')}
    <g transform="translate({fruitAt[0]} {fruitAt[1]})">
      {#if !pick}<path d="M0.5 -2.5C1 -6 3 -8 5.5 -9" class="garnish__leaf-line garnish__stem" />{/if}
      <circle r="3.2" fill="#b8322a" class="garnish__fruit" />
      <circle cx="-1" cy="-1" r="0.8" class="garnish__shine" />
    </g>
  {:else if has('olive')}
    <g transform="translate({fruitAt[0]} {fruitAt[1]})">
      <ellipse rx="3.6" ry="2.8" fill="#7f8f3a" class="garnish__fruit" transform="rotate(-25)" />
      <circle cx="1.2" cy="-0.6" r="1" fill="#b8322a" />
    </g>
  {/if}
  {#if has('nutmeg')}
    <g class="garnish__dust">
      <circle cx="25" cy={top + 0.3} r="0.6" /><circle cx="28.5" cy={top - 0.2} r="0.5" />
      <circle cx="31" cy={top + 0.4} r="0.6" /><circle cx="34" cy={top} r="0.5" />
      <circle cx="29.5" cy={top + 0.8} r="0.4" />
    </g>
  {/if}
</svg>

<style>
  /* Global class names so themes can restyle the colours; the shapes stay here. */
  .drink__glass :global(.glass__body) {
    fill: rgb(214 232 236 / 0.35);
  }
  .drink__glass :global(.glass__metal) {
    fill: #c9ccc8;
    filter: url(#dm-wash);
  }
  .drink__glass :global(.glass__wash) {
    filter: url(#dm-wash);
  }
  .drink__glass :global(.glass__liquid) {
    fill: var(--liquid, #d9d48a);
  }
  .drink__glass :global(.glass__surface) {
    fill: var(--liquid, #d9d48a);
    opacity: 0.6;
    filter: brightness(1.25);
  }
  .drink__glass :global(.glass__ice) {
    fill: rgb(255 255 255 / 0.4);
    stroke: rgb(43 33 24 / 0.35);
    stroke-width: 0.6;
  }
  .drink__glass :global(.glass__bubbles) {
    fill: none;
    stroke: rgb(255 255 255 / 0.8);
    stroke-width: 0.5;
  }
  .drink__glass :global(.glass__glint) {
    fill: rgb(255 255 255 / 0.75);
  }
  .drink__glass :global(.glass__crushed) {
    fill: #f4f2ec;
    stroke: var(--sketch-ink, #2b2118);
    stroke-width: 0.9;
    filter: url(#dm-line);
  }
  .drink__glass :global(.glass__ink),
  .drink__glass :global(.glass__salt) {
    fill: none;
    stroke: var(--sketch-ink, #2b2118);
    stroke-width: 1;
    stroke-linecap: round;
    stroke-linejoin: round;
    filter: url(#dm-line);
  }
  .drink__glass :global(.glass__salt) {
    stroke: #fff;
    stroke-width: 1.6;
    filter: none;
  }
  .drink__glass :global(.glass__straw) {
    fill: none;
    stroke: #c7473a;
    stroke-width: 2.2;
    stroke-linecap: round;
    filter: url(#dm-wash);
  }
  .drink__glass :global(.glass__pick) {
    fill: none;
    stroke: #8a6a3e;
    stroke-width: 0.9;
    stroke-linecap: round;
  }
  .drink__glass :global(.garnish__fruit) {
    stroke: var(--sketch-ink, #2b2118);
    stroke-width: 0.7;
    filter: url(#dm-wash);
  }
  .drink__glass :global(.garnish__pith) {
    fill: rgb(255 250 225 / 0.55);
  }
  .drink__glass :global(.garnish__segments) {
    fill: none;
    stroke: rgb(255 250 225 / 0.85);
    stroke-width: 0.6;
  }
  .drink__glass :global(.garnish__twist) {
    fill: none;
    stroke-width: 1.7;
    stroke-linecap: round;
    filter: url(#dm-wash);
  }
  .drink__glass :global(.garnish__mint) {
    fill: #5d9443;
    filter: url(#dm-wash);
  }
  .drink__glass :global(.garnish__leaf-line) {
    fill: none;
    stroke: #3f6b2e;
    stroke-width: 0.8;
    stroke-linecap: round;
  }
  .drink__glass :global(.garnish__stem) {
    stroke: #6b4a2a;
  }
  .drink__glass :global(.garnish__shine) {
    fill: rgb(255 255 255 / 0.7);
  }
  .drink__glass :global(.garnish__dust) {
    fill: #7a4b28;
  }
</style>
