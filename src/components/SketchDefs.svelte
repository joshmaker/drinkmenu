<!--
  SVG filters shared by every GlassSketch on the page, defined once.
  - dm-wash: watercolour. Wobbles the edges, mottles the paint a little,
    and darkens the rim of each wash where the pigment would pool as it dries.
  - dm-line: a pen line drawn by hand, gently wavering.
  - dm-ink: a bolder waver, for ornaments that should look inked or carved by hand, plus a
    hint of ink bleeding into the paper.
  - dm-press: letterpress printing. Roughens the edges of text very slightly and thins the ink
    in a fine, uneven speckle.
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
