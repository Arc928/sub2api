<template>
  <div class="orbit" aria-hidden="true">
    <svg viewBox="-270 -166 540 332" fill="none" class="paths" focusable="false">
      <defs>
        <linearGradient id="orbit-stroke" x1="0" x2="1" y1="1" y2="0">
          <stop stop-color="#87a6ff" stop-opacity=".16" />
          <stop offset=".19" stop-color="#6fc4ff" stop-opacity=".92" />
          <stop offset=".4" stop-color="#7fdaff" stop-opacity=".19" />
          <stop offset=".67" stop-color="#94c9ff" stop-opacity=".38" />
          <stop offset=".87" stop-color="#b1fcff" />
          <stop offset="1" stop-color="#5595ff" stop-opacity=".25" />
        </linearGradient>
        <radialGradient id="orbit-star">
          <stop stop-color="white" />
          <stop offset=".12" stop-color="#c6faff" />
          <stop offset=".27" stop-color="#60d9ff" stop-opacity=".45" />
          <stop offset="1" stop-color="#0484fa" stop-opacity="0" />
        </radialGradient>
        <g id="orbit-flare">
          <circle r="16" fill="url(#orbit-star)" />
          <path d="M-14 0Q0 -.3 0-12Q0-.3 14 0Q0 .3 0 12Q0 .3-14 0" fill="#eaffff" />
        </g>
        <!-- Use the same paths for the far side and the near rim. -->
        <g id="orbit-disk" stroke="url(#orbit-stroke)">
          <ellipse v-for="n in 12" :key="n" :rx="211 + n * 3.9" :ry="85 + n * 1.48"
            stroke-width=".7" :opacity=".5 - .032 * n" />
          <ellipse rx="210" ry="85" stroke-width="1.35" />
          <ellipse rx="260" ry="104" stroke-width=".8" />
          <ellipse rx="244" ry="98" stroke-dasharray=".5 5" stroke-linecap="round" opacity=".65" />
        </g>
        <clipPath id="orbit-front"><rect x="-270" width="540" height="112" /></clipPath>
      </defs>
      <circle r="159" stroke="#90cdff" stroke-width=".75" opacity=".21" />
      <circle r="145" stroke="#acdeff" stroke-width="5" stroke-dasharray=".8 6.8" opacity=".35" />
      <circle r="132" stroke="url(#orbit-stroke)" stroke-width=".8" />
      <g transform="rotate(25)">
        <ellipse rx="222" ry="99" stroke="url(#orbit-stroke)" opacity=".65" />
        <ellipse rx="222" ry="99" class="satellite reverse" pathLength="100" />
      </g>
      <g transform="rotate(-19)">
        <use href="#orbit-disk" />
        <ellipse rx="260" ry="104" class="satellite" pathLength="100" />
      </g>
      <g fill="#b9e8ff">
        <circle cx="131" cy="-90" r="2.2" />
        <circle cx="110" cy="115" r="1.8" />
        <circle cx="-146" cy="63" r="1.6" />
        <circle cx="-173" cy="-44" r="1.8" />
        <circle cx="229" cy="48" r="1.4" />
      </g>
      <use href="#orbit-flare" transform="translate(-99 -124) scale(.59)" />
      <use href="#orbit-flare" transform="translate(173 71) scale(.5)" />
    </svg>
    <div class="core"></div>
    <svg viewBox="-270 -166 540 332" fill="none" class="paths" focusable="false">
      <g transform="rotate(-19)">
        <use href="#orbit-disk" clip-path="url(#orbit-front)" />
        <use href="#orbit-flare" transform="translate(197 29) rotate(19) scale(.82)" />
        <use href="#orbit-flare" transform="translate(-161 60) rotate(19) scale(.8)" />
      </g>
    </svg>
    <div class="glyph"><slot /></div>
  </div>
</template>

<style scoped>
.orbit {
  width: min(100%, 35rem);
  aspect-ratio: 540 / 332;
  position: relative;
  display: grid;
  place-items: center;
  pointer-events: none;
}
.orbit::before, .orbit::after {
  content: '';
  position: absolute;
  inset: -34% -32%;
  background: radial-gradient(closest-side, #157bff78, #1265da33 48%, transparent);
}
.orbit::after {
  inset: -26% -9%;
  background:
    radial-gradient(1.4px 1.4px at 33% 47%, #dcfaff, transparent) 0 0 / 113px 71px,
    radial-gradient(1px 1px at 29% 26%, #aadeff, transparent) 0 0 / 83px 64px,
    radial-gradient(1.3px 1.3px at 78% 35%, #83cbff, transparent) 0 0 / 57px 93px;
  transform: rotate(-16deg);
  mask-image: radial-gradient(closest-side, transparent 28%, #000b 55%, transparent);
}
.paths, .core, .glyph { position: absolute; }
.paths { width: 100%; overflow: visible; }
.core {
  width: 43%;
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(ellipse at 27% 5%, #84e6ff4a, transparent 34%),
    radial-gradient(ellipse at 50% 47%, #06193b, #071e46 48%, #0e4286 66%, #85e4ff 75%);
  box-shadow:
    inset 1px 2px 2px #b9ffff, inset -1px -1px 3px #72c8ff,
    inset 4px 5px 16px #4db8ff96, inset -6px -12px 32px #2b7cff70,
    0 -3px 22px #77dfff63, 0 0 66px 8px #207bff61;
}
.core::after {
  content: '';
  position: absolute;
  inset: 3%;
  border-radius: 50%;
  background: linear-gradient(148deg, #e3ffff32, transparent 26% 77%, #63baff55);
}
.glyph { width: 61%; aspect-ratio: 1; }
.glyph :slotted(canvas) {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 0 5px #7dd6ff73);
}
.glyph :slotted(img) {
  position: absolute;
  inset: 32%;
  width: 36%;
  height: 36%;
  object-fit: contain;
  border-radius: 25%;
}
.satellite {
  stroke: #f6fdff;
  stroke-width: 4;
  stroke-dasharray: .01 99.99;
  stroke-linecap: round;
  filter: drop-shadow(0 0 3px #6ffbff) drop-shadow(0 0 7px #009dff);
}
@media (prefers-reduced-motion: no-preference) {
  .glyph :slotted(canvas[data-ready] + img) { display: none; }
  .satellite { animation: revolve 42s linear infinite; }
  .reverse { animation: revolve 53s -22s linear infinite reverse; }
}
@media (prefers-reduced-motion: reduce) {
  .glyph :slotted(canvas) { visibility: hidden; }
}
@keyframes revolve { to { stroke-dashoffset: -100; } }
</style>
