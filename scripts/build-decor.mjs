// Builds css/decor.css: the paint that only decorates, as classes.
// Usage: node scripts/build-decor.mjs           write css/decor.css
//        node scripts/build-decor.mjs --check   write nothing; fail when css/decor.css is out of date
//
// A drip, a splatter, a brushstroke under a word, a torn strip of tape, the signature: each is
// a shape the brush engine (src/brush.js) draws from a seed. A shape that never changes needs
// no script in the page, so this draws each one once and writes it into the stylesheet as the
// mask of a flat coat of paint. The page writes a class and picks the paint.
//
// css/decor.css is in the repository, like css/tokens.css. Never edit it: change this script
// and run it.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { rng, strokePath, bristleHoles, roughFilter, splatter, dripShape } from '../src/brush.js';
import { ink } from '../src/signature-ink.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'css', 'decor.css');
const check = process.argv.includes('--check');

const f = (n) => Math.round(n * 100) / 100;

/** An SVG as a url() for a stylesheet. A mask only reads its alpha, so every shape is black. */
function url(svg) {
  const tight = svg.replace(/\s*\n\s*/g, '').replace(/>\s+</g, '><');
  return `url("data:image/svg+xml,${encodeURIComponent(tight).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',')}")`;
}

const svg = (box, body, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${more}>${body}</svg>`;

// ── Drips ───────────────────────────────────────────────────────────────────

// The drips of one stretch of edge, TILE px wide, which repeats along a longer edge: a wide
// edge gets more drips, never wider ones. Each drip is a layer of its own, so each can run
// down at its own moment. They are as tall as the element: a drip's length is a share of that.
const TILE = 820, TALL = 100, DRIPS = 4;

function drips(seed) {
  const r = rng(seed);
  return Array.from({ length: DRIPS }, (_, i) => {
    const w = 7 + r() * 14;
    const x = (i + 0.2 + r() * 0.6) * (TILE / DRIPS) - w / 2;
    const len = 0.3 + r() * 0.7;
    const wait = 1.5 + r() * 4, run = 1.1 * (0.6 + len);
    // The drip is drawn in px across and in hundredths of the height down, so its bead would
    // be squeezed where the element is lower than 100px: the bead is drawn for a height of 64px.
    const tall = len * 64;
    const shape = svg(`0 -3 ${TILE} 67`, `<defs>${roughFilter('r', seed + i, 1.4, 0.03)}</defs>
      <path d="${dripShape(f(w), f(tall))}" transform="translate(${f(x)})" filter="url(#r)"/>`, 'preserveAspectRatio="none"');
    return { shape: url(shape), len, wait, run };
  });
}

// cubic-bezier(0.5, 0, 0.75, 0), --ease-drip: how far a drip has run after a share t of its time
function gravity(t) {
  const bez = (a, b, s) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (bez(0.5, 0.75, mid) < t) lo = mid; else hi = mid; }
  return bez(0, 0, (lo + hi) / 2);
}

/** Keyframes that slide every drip of a set down from behind the edge, each in its own time. */
function running(name, set) {
  const total = Math.max(...set.map((d) => d.wait + d.run));
  const stops = 48;
  let css = `@keyframes ${name} {\n`;
  for (let i = 0; i <= stops; i++) {
    const at = (i / stops) * total;
    const places = set.map((d) => {
      const done = gravity(Math.min(1, Math.max(0, (at - d.wait) / d.run)));
      return `0 calc(var(--drip-height) * ${f(done - 1)})`;
    });
    css += `    ${f((i / stops) * 100)}% { mask-position: ${places.join(', ')}; }\n`;
  }
  return { css: `${css}  }`, total: f(total) };
}

// ── The rest ────────────────────────────────────────────────────────────────

function stroke(seed, H, taper, holes, scale) {
  const W = 300;
  return url(svg(`0 0 ${W} ${H}`, `<defs>${roughFilter('r', seed, scale)}</defs>
    <path fill-rule="evenodd" d="${strokePath(W, H, seed, { taper })}${bristleHoles(W, H, seed, holes)}" filter="url(#r)"/>`, 'preserveAspectRatio="none"'));
}

const splat = (seed) => url(svg('0 0 200 200', `<defs>${roughFilter('r', seed, 4, 0.06)}</defs><g filter="url(#r)">${splatter(200, 200, seed, '#000')}</g>`));

// torn ends: a zig-zag on the left and right edges, and a tilt
function tape(seed) {
  const r = rng(seed);
  const j = () => (r() * 3).toFixed(1);
  const left = [0, 25, 50, 75, 100].map((y) => `${j()}% ${y}%`);
  const right = [100, 75, 50, 25, 0].map((y) => `${(100 - Number(j())).toFixed(1)}% ${y}%`);
  return { tear: `polygon(${[...left, ...right].join(', ')})`, tilt: `${((r() - 0.5) * 4).toFixed(1)}deg` };
}

// The artist's name as outlines, with the flourish under it: the same hand whether or not the
// signature font has arrived.
const SIGNATURE_BELOW = 0.36; // room under the line of writing for the flourish, in em
function signature() {
  const below = ink.em * SIGNATURE_BELOW;
  const flourish = strokePath(ink.width, ink.em * 0.22, 7, { taper: 0.45, wobble: 0.2 });
  return url(svg(`0 ${-ink.rise} ${ink.width} ${f(ink.em + below)}`,
    `<path d="${ink.path}"/><path d="${flourish}" transform="translate(0 ${f(ink.em - ink.rise + below * 0.3)}) rotate(-0.6 ${ink.width / 2} 0)"/>`));
}

const SEEDS = [1, 2, 3, 4];
const PIGMENTS = ['brand', 'partner', 'complement'];
const ROLES = ['accent', 'stroke', 'highlight', 'ink', 'surface', 'tape', 'success', 'warning', 'danger', 'info'];

const first = drips(11), again = drips(29);
const run = running('drip-run', first), rerun = running('drip-run-again', again), once = running('drip-run-once-more', again);
const layers = (set) => set.map((d) => d.shape).join(',\n      ');
const tapes = SEEDS.map((s) => tape(s * 5 + 2));

const css = `/* Generated by scripts/build-decor.mjs from the brush engine in src/brush.js. Do not edit:
   change the script and run "npm run decor".

   The paint that only decorates. None of it means anything: a screen reader is told nothing,
   and what an element says is in its own words.

     <span class="drip" data-pigment="brand"></span>            paint running off the bottom edge of a band
     <span class="splatter" data-pigment="complement"></span>   a flick of paint
     <span class="stroke">a word</span>                         a brushstroke under it
     <span class="tape">ActivityPub</span>                      a strip of masking tape, as a tag
     <p class="signature" data-year="26"><span>Signed: Art Van der Vennet, 2026</span></p>

   The paint is --paint. data-pigment picks it by name (a pigment: brand, partner, complement;
   or a role: accent, stroke, highlight, ink, surface, tape, success, warning, danger, info),
   and style="--paint: …" sets any other. data-seed="2", "3" or "4" gives another drawing of
   the same thing. */
@layer gesso.layout {
${PIGMENTS.map((p) => `  [data-pigment='${p}'] { --paint: var(--pigment-${p}); }`).join('\n')}
${ROLES.map((p) => `  [data-pigment='${p}'] { --paint: var(--${p}); }`).join('\n')}

  /* One brushstroke, for a rule elsewhere to paint with: css/artui.css lays it under the
     current link of a navigation. */
  :root { --shape-stroke: ${stroke(11, 24, 0.2, 3, 2.5)}; }

  /* ── Drip ──────────────────────────────────────────────────────────────── */

  /* Paint running off an edge. It hangs from its own top edge, so put it right under what
     drips: .band-drip in layout.css puts it under a band. Empty, and hidden from a screen
     reader by having nothing in it.
     The drips of ${TILE}px of edge, repeated along a longer one. Each waits a few seconds and
     then runs down, a long one for longer. --drip-height is how far the longest hangs. */
  .drip {
    --drip-height: 4rem;
    display: block;
    block-size: var(--drip-height);
    margin-block-start: -1px;
    background: var(--paint, var(--accent));
    pointer-events: none;
  }

  /* <header class="header"> carries the same drips on its bottom edge, in two coats (see
     layout.css and paintHeader()). The shapes and their run are said here, once, for both. */
  .drip,
  .header::before,
  .header::after {
    mask-image:
      ${layers(first)};
    mask-repeat: repeat-x;
    mask-size: ${TILE}px 100%;
    mask-position: 0 0;
  }

  /* Fresh paint on the header drips again, and other drips. */
  .header[data-drips]::before,
  .header[data-drips]::after {
    mask-image:
      ${layers(again)};
  }

  ${run.css}

  ${rerun.css}

  ${once.css}

  @media (prefers-reduced-motion: no-preference) {
    .drip,
    .header::before,
    .header::after {
      animation: drip-run ${run.total}s linear both;
    }

    .header[data-drips='again']::before,
    .header[data-drips='again']::after {
      animation-name: drip-run-again;
      animation-duration: ${rerun.total}s;
    }

    /* the same run under another name: an animation only starts again when its name changes */
    .header[data-drips='once-more']::before,
    .header[data-drips='once-more']::after {
      animation-name: drip-run-once-more;
      animation-duration: ${once.total}s;
    }
  }

  /* ── Splatter ──────────────────────────────────────────────────────────── */

  /* A flick of paint. One per view at most: on an empty state, a 404, tucked behind a
     heading. --splatter-size is how wide it is. */
  .splatter {
    display: inline-block;
    inline-size: var(--splatter-size, 10rem);
    aspect-ratio: 1;
    background: var(--paint, var(--accent));
    mask: ${splat(21)} center / 100% 100% no-repeat;
    pointer-events: none;
  }
${SEEDS.slice(1).map((s) => `  .splatter[data-seed='${s}'] { mask-image: ${splat(21 + s * 13)}; }`).join('\n')}

  /* ── Stroke ────────────────────────────────────────────────────────────── */

  /* A hand-painted brushstroke under inline text, behind it (data-variant="highlight") or
     through it (data-variant="strike"). The text stays plain text.
     --stroke-offset and --stroke-size place and size the underline, in em. */
  .stroke {
    position: relative;
    isolation: isolate;
  }

  .stroke::after {
    content: '';
    position: absolute;
    z-index: -1;
    inset-inline: -0.12em;
    inset-block-end: var(--stroke-offset, -0.28em);
    block-size: var(--stroke-size, 0.38em);
    background: var(--paint, var(--stroke));
    mask: ${stroke(3, 24, 0.2, 3, 2.5)} 0 0 / 100% 100% no-repeat;
    pointer-events: none;
  }
${SEEDS.slice(1).map((s) => `  .stroke[data-seed='${s}']::after { mask-image: ${stroke(3 + s * 4, 24, 0.2, 3, 2.5)}; }`).join('\n')}

  .stroke[data-variant='highlight']::after {
    inset-inline: -0.25em;
    inset-block: 0.12em -0.04em;
    block-size: auto;
    background: var(--paint, var(--highlight));
    mask-image: ${stroke(5, 60, 0.08, 6, 4)};
    opacity: var(--stroke-highlight-opacity, 0.55);
  }

  .stroke[data-variant='strike']::after {
    z-index: 1;
    inset-block: 0.48em auto;
    block-size: 0.22em;
    opacity: 0.85;
  }

  /* ── Tape ──────────────────────────────────────────────────────────────── */

  /* A strip of masking tape used as a tag or a label: dark ink on tape. Its ends are torn and
     it sits a little crooked, each of four in a row its own way; data-flat lays it straight,
     for a dense list. data-pigment puts a dab of that paint before the text, which must still
     say what the colour means. */
  .tape {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    padding: 0.3em 0.85em;
    background: var(--tape) repeating-linear-gradient(90deg, oklch(100% 0 0 / 0.08) 0 2px, transparent 2px 5px);
    box-shadow: var(--shadow-tape);
    color: var(--on-tape);
    font: var(--weight-medium) var(--step--1) / 1.2 var(--font-body);
    white-space: nowrap;
    rotate: ${tapes[0].tilt};
    clip-path: ${tapes[0].tear};
  }
${tapes.slice(1).map((t, i) => `  .tape:nth-child(4n + ${i + 2}) { rotate: ${t.tilt}; clip-path: ${t.tear}; }`).join('\n')}
  .tape[data-flat] { rotate: none; }

  .tape[data-pigment]::before {
    content: '';
    flex: none;
    inline-size: 0.7em;
    aspect-ratio: 1;
    border-radius: 48% 52% 45% 55% / 55% 45% 55% 45%;
    background: var(--paint);
  }

  /* ── Signature ─────────────────────────────────────────────────────────── */

  /* The artist's signature, painted in the corner like on a canvas. In the footer of every
     page, once. What it says is in a <span>, which is read out and not shown; the hand is a
     drawing. data-year puts the year after it, as painters do: data-year="26" for ’26. */
  .signature {
    --signature-size: calc(var(--step-3) * 1.35);
    display: inline-flex;
    align-items: flex-start;
    padding: 0 var(--space-2) var(--space-3);
    color: var(--paint, var(--stroke));
    rotate: -5deg;
    transform-origin: right bottom;
    white-space: nowrap;
  }

  .signature > span {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .signature::before {
    content: '';
    inline-size: calc(var(--signature-size) * ${f(ink.width / ink.em)});
    block-size: calc(var(--signature-size) * ${f(1 + SIGNATURE_BELOW)});
    background: currentColor;
    mask: ${signature()} center / 100% 100% no-repeat;
  }

  .signature[data-year]::after {
    content: '\\2019' attr(data-year);
    /* on the line the name is written on: the drawing's baseline, less the year's own ascent */
    margin-block-start: calc(var(--signature-size) * ${f(ink.rise / ink.em)} - 0.8em);
    margin-inline-start: 0.35em;
    font: var(--step-2) / 1 var(--font-signature);
  }

  /* ── Painted in ────────────────────────────────────────────────────────── */

  /* data-animate: a stroke or the signature is painted in from the left when it comes into the
     page. With reduced motion it is simply there. */
  @keyframes paint-in {
    from { clip-path: inset(-60% 100% -60% -10%); }
    to { clip-path: inset(-60% -10% -60% -10%); }
  }

  @media (prefers-reduced-motion: no-preference) {
    .stroke[data-animate]::after,
    .signature[data-animate] {
      animation: paint-in var(--dur-stroke) var(--ease-brush) both;
    }
  }

  /* Where the reader's own colours are forced, a coat of paint under a mask would be a block
     of their text colour. Decoration goes; the tape keeps its words and gets an edge. */
  @media (forced-colors: active) {
    .drip,
    .splatter,
    .stroke::after,
    .header::before,
    .header::after {
      display: none;
    }

    .tape {
      border: 1px solid;
      clip-path: none;
      rotate: none;
    }

    .signature::before {
      background: CanvasText;
    }
  }
}
`;

if (check) {
  if (!existsSync(out) || readFileSync(out, 'utf8') !== css) {
    console.error('decor: css/decor.css is out of date. Run "npm run decor" and commit the result.');
    process.exit(1);
  }
  console.log('decor: css/decor.css is up to date');
} else {
  writeFileSync(out, css);
  console.log(`decor: css/decor.css written (${(css.length / 1024).toFixed(0)} kB)`);
}
