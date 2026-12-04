<!--
  SVG filters shared by every GlassSketch on the page, defined once.
  - dm-wash: watercolour. Wobbles the edges, mottles the paint a little,
    and darkens the rim of each wash where the pigment would pool as it dries.
  - dm-line: a pen line drawn by hand, gently wavering.
  - dm-ink: a bolder waver, for ornaments that should look inked or carved by hand, plus a
    hint of ink bleeding into the paper.
  - dm-press: letterpress printing. Roughens the edges of text very slightly and thins the ink
    in a fine, uneven speckle.
  - dm-paint: a finer watercolour than dm-wash. Loose edges, blooms where the pigment settled
    unevenly, a grain where it granulated in the paper's tooth, and a soft dark tide-line at the edge.
  - dm-shade: a mask that fades from nothing at the top left to full at the bottom right, so a
    heavier line or a darker glaze shows only on the shadow side of what it's applied to.
  - dm-hatch: fine horizontal rules, for themes that fill drinks with engraved lines rather than
    paint. Coloured by --sketch-hatch.
  Not display:none, which would switch the filters off in some browsers.
-->
<svg class="sketch-defs" width="0" height="0" aria-hidden="true" focusable="false">
  <filter id="dm-wash" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="4" result="warp" />
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="wobbly" />
    <feTurbulence type="fractalNoise" baseFrequency="0.18" numOctaves="3" seed="9" result="grain" />
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.2" result="grainAlpha" />
    <feComposite in="wobbly" in2="grainAlpha" operator="in" result="grained" />
    <feMorphology in="wobbly" operator="erode" radius="0.9" result="inner" />
    <feComposite in="wobbly" in2="inner" operator="out" result="edge" />
    <feColorMatrix in="edge" type="matrix" values="0.65 0 0 0 0  0 0.65 0 0 0  0 0 0.65 0 0  0 0 0 0.55 0" result="edgeDark" />
    <feMerge>
      <feMergeNode in="grained" />
      <feMergeNode in="edgeDark" />
    </feMerge>
  </filter>
  <filter id="dm-line" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="2" result="warp" />
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
  </filter>
  <filter id="dm-ink" x="-5%" y="-30%" width="110%" height="160%">
    <feTurbulence type="fractalNoise" baseFrequency="0.03 0.05" numOctaves="2" seed="5" result="warp" />
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.8" xChannelSelector="R" yChannelSelector="G" />
    <feGaussianBlur stdDeviation="0.3" />
  </filter>
  <filter id="dm-press" x="-2%" y="-10%" width="104%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="3" result="warp" />
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="0.9" xChannelSelector="R" yChannelSelector="G" result="rough" />
    <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="8" result="speckle" />
    <feColorMatrix in="speckle" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.5 0 0 0 0.75" result="inkAlpha" />
    <feComposite in="rough" in2="inkAlpha" operator="in" />
  </filter>
  <filter id="dm-paint" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="11" result="warp" />
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.4" xChannelSelector="R" yChannelSelector="G" result="loose" />
    <feGaussianBlur in="loose" stdDeviation="0.25" result="soft" />
    <!-- blooms: broad patches where the wash is thinner -->
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="23" result="bloom" />
    <feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 0.15" result="bloomAlpha" />
    <!-- granulation: a fine speckle of denser pigment -->
    <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="2" seed="5" result="grain" />
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.6 0 0 0 0.68" result="grainAlpha" />
    <feComposite in="soft" in2="bloomAlpha" operator="in" result="bloomed" />
    <feComposite in="bloomed" in2="grainAlpha" operator="in" result="painted" />
    <!-- tide-line: pigment that ran to the edge of the wash and dried there -->
    <feMorphology in="loose" operator="erode" radius="0.7" result="inner" />
    <feComposite in="loose" in2="inner" operator="out" result="edge" />
    <feGaussianBlur in="edge" stdDeviation="0.3" result="edgeSoft" />
    <feColorMatrix in="edgeSoft" type="matrix" values="0.62 0 0 0 0  0 0.6 0 0 0  0 0 0.6 0 0  0 0 0 0.7 0" result="edgeDark" />
    <feMerge>
      <feMergeNode in="painted" />
      <feMergeNode in="edgeDark" />
    </feMerge>
  </filter>
  <linearGradient id="dm-shade-ramp" x1="0.15" y1="0.1" x2="0.95" y2="0.85">
    <stop offset="0.3" stop-color="#fff" stop-opacity="0" />
    <stop offset="1" stop-color="#fff" stop-opacity="1" />
  </linearGradient>
  <mask id="dm-shade" maskContentUnits="objectBoundingBox" x="-0.2" y="-0.2" width="1.4" height="1.4">
    <rect x="-0.2" y="-0.2" width="1.4" height="1.4" fill="url(#dm-shade-ramp)" />
  </mask>
  <pattern id="dm-hatch" width="6" height="3" patternUnits="userSpaceOnUse">
    <rect width="6" height="1.2" style="fill: var(--sketch-hatch, currentColor)" />
  </pattern>
</svg>

<style>
  .sketch-defs {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
  }
</style>
