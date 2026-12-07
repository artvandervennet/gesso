// Generated from src/art-button.js and src/art-button.css by scripts/build-components.mjs. Do not edit: change the source and run "npm run components".
import { rng, seedFrom, dripShape, roughFilter, sheet, define } from './brush.js';
const styles = `:host { display: inline-block; position: relative; vertical-align: middle; isolation: isolate;
  --base: var(--accent); --fill: color-mix(in oklch, var(--accent), black 24%); --ink-base: var(--on-accent); --ink-fill: var(--on-accent); --ring: transparent;
  /* The paint that spreads is two round dabs that overlap, each a little off the centre, so
     its edge is no even circle. Where they sit and how wide they get is said once, here: the
     paint is cut to them, and so is the new ink of a label that changes colour. --d, which
     the script sets, is the button's diagonal and a bit: wide enough to reach the corners. */
  --dab-1: circle closest-side at 45% 43%;
  --dab-2: circle closest-side at 55% 57%;
  --spread: calc(var(--d, 300px) * 1.1); }
/* The declarations marked !important are the ones a page's reset tends to set on every
   element or every link (padding, font, colour, underline, corners). A rule in the page
   beats a ::slotted rule from in here unless this one is important, and without them a
   framework's reset (Tailwind's, for one) takes the button's shape and ink away. */
::slotted(button), ::slotted(a) {
  all: unset;
  box-sizing: border-box; position: relative; z-index: 1;
  display: inline-flex; align-items: center; gap: var(--space-2);
  min-block-size: 2.75rem; /* 44px target */
  padding: var(--space-2) var(--space-6) !important;
  font: var(--weight-bold) var(--step-0)/1.2 var(--font-body) !important;
  border-radius: var(--radius-dab) !important;
  cursor: pointer;
  /* a control: a long press selects no label, and a tap waits for no second tap */
  -webkit-user-select: none; user-select: none; touch-action: manipulation;
  text-decoration: none !important;
  background: transparent !important;
  color: var(--ink-base) !important;
  /* The colour changes when the paint is about halfway, coming and going. On a secondary
     button that is only what isn't a letter, an icon or an underline: for the letters, see
     "the ink of the label" below. */
  transition: color var(--dur-dab) linear calc(var(--dur-wash) * 0.55);
}
:host([size="s"]) ::slotted(*) { min-block-size: 2.25rem; padding: var(--space-1) var(--space-4) !important; font-size: var(--step--1) !important; }
:host([size="l"]) ::slotted(*) { min-block-size: 3.25rem; padding: var(--space-3) var(--space-8) !important; font-size: var(--step-1) !important; }

/* The button never moves. On hover or keyboard focus, paint spreads from the centre until it's
   full. A click leaves the focus on the button too, and so does a dialog that closes and hands
   the focus back: that focus fills nothing, or the button would stay filled until the next click
   somewhere else. So the fill follows :focus-visible, the focus the outline shows. A :host() rule
   can't see that on the element in the slot, so the script says it with data-keyfocus. */
.paint { position: absolute; inset: 0; z-index: 0; border-radius: var(--radius-dab); overflow: hidden; background: var(--base); box-shadow: inset 0 0 0 2px var(--ring); pointer-events: none; }
/* The paint is one coat, cut to the two dabs by a mask, so that a paint you can see through
   is no darker where they overlap. The dabs grow from nothing.
   Each mask property is there twice. A Chrome from before 2024 only knows the -webkit- name,
   and without a mask the coat would cover the button at rest. */
.blob {
  position: absolute; inset: 0; background: var(--fill);
  --dabs: radial-gradient(var(--dab-1), #000 calc(100% - 1px), transparent), radial-gradient(var(--dab-2), #000 calc(100% - 1px), transparent);
  -webkit-mask-image: var(--dabs); mask-image: var(--dabs);
  -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
  -webkit-mask-position: center; mask-position: center;
  -webkit-mask-size: 0 0; mask-size: 0 0;
  transition: -webkit-mask-size calc(var(--dur-wash) * 1.25) var(--ease-brush), mask-size calc(var(--dur-wash) * 1.25) var(--ease-brush);
}
:host([data-keyfocus]:not([data-disabled])) .blob { -webkit-mask-size: var(--spread) var(--spread); mask-size: var(--spread) var(--spread); }
:host([data-keyfocus]:not([data-disabled])) ::slotted(*) { color: var(--ink-fill) !important; transition-delay: calc(var(--dur-wash) * 0.45); }
/* Hover fills only where there is a pointer that hovers. A phone leaves :hover on the button
   that was tapped, until the next tap somewhere else, and it would stay filled that long.
   There the press answers: the dab under the finger (.press). */
@media (hover: hover) and (pointer: fine) {
  :host(:hover:not([data-disabled])) .blob { -webkit-mask-size: var(--spread) var(--spread); mask-size: var(--spread) var(--spread); }
  :host(:hover:not([data-disabled])) ::slotted(*) { color: var(--ink-fill) !important; transition-delay: calc(var(--dur-wash) * 0.45); }
}
/* With reduced motion there is no dab, so the button is filled for as long as it is pressed. */
@media (prefers-reduced-motion: reduce) {
  :host(:active:not([data-disabled])) .blob { -webkit-mask-size: var(--spread) var(--spread); mask-size: var(--spread) var(--spread); }
  :host(:active:not([data-disabled])) ::slotted(*) { color: var(--ink-fill) !important; }
}

/* primary: the brand pigment, deepening from the centre */
/* secondary: an outline that fills with the brand pigment */
:host([variant="secondary"]) { --base: transparent; --ring: var(--accent); --fill: var(--accent); --ink-base: var(--accent); --ink-fill: var(--on-accent); }
/* The ink of the label. A secondary button's changes colour, and each letter changes where
   the paint reaches it, not all of them at one moment. So its letters aren't drawn in a
   colour of their own: they are cut out of a ground in the old ink, over which the same two
   dabs grow in the new ink, at the pace of the paint.
   They are cut out at rest too. A browser can draw cut-out letters a little thinner than
   plain ones (Chrome on a Mac does, for light letters on dark), and a label that went from
   the one to the other when the pointer arrived would flicker.
   Not where the browser can't cut a ground to the letters. Not on paper, where grounds are
   left out. Not where the reader's own colours are forced, which takes the dabs away. And
   not for a label with an emoji in it (the script says so): cut out, an emoji is a blot.
   In each of those the whole label changes colour at one moment, about halfway. */
@supports (background-clip: text) {
  @media screen and (forced-colors: none) {
    /* The ground and the dabs are important, the see-through letters are not: a page that
       sets a colour of its own on the letters keeps a label you can read. */
    :host([variant="secondary"]:not([data-emoji])) ::slotted(*) {
      background-color: var(--ink-base) !important;
      background-image: radial-gradient(var(--dab-1), var(--ink-fill) calc(100% - 1px), transparent), radial-gradient(var(--dab-2), var(--ink-fill) calc(100% - 1px), transparent) !important;
      background-repeat: no-repeat !important; background-origin: border-box !important;
      /* centred on the paint, which is centred on the host: the script says how far that is from here */
      background-position: calc(50% + var(--ink-x, 0px)) calc(50% + var(--ink-y, 0px)) !important;
      background-size: 0 0 !important;
      background-clip: text !important;
      -webkit-text-fill-color: transparent;
      /* the ground changes as the colour does, for when the theme changes: letters and icon stay together */
      transition: color var(--dur-dab) linear calc(var(--dur-wash) * 0.55), background-color var(--dur-dab) linear calc(var(--dur-wash) * 0.55),
        background-size calc(var(--dur-wash) * 1.25) var(--ease-brush);
    }
    :host([variant="secondary"]:not([data-emoji])[data-keyfocus]:not([data-disabled])) ::slotted(*) {
      background-size: var(--spread) var(--spread) !important;
      transition-delay: calc(var(--dur-wash) * 0.45), calc(var(--dur-wash) * 0.45), 0s;
    }
    @media (hover: hover) and (pointer: fine) {
      :host([variant="secondary"]:not([data-emoji]):hover:not([data-disabled])) ::slotted(*) {
        background-size: var(--spread) var(--spread) !important;
        transition-delay: calc(var(--dur-wash) * 0.45), calc(var(--dur-wash) * 0.45), 0s;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      :host([variant="secondary"]:not([data-emoji]):active:not([data-disabled])) ::slotted(*) { background-size: var(--spread) var(--spread) !important; }
    }
  }
}
/* quiet: a text link that fills with a wash */
:host([variant="quiet"]) { --base: transparent; --fill: var(--accent-wash); --ink-base: var(--accent); --ink-fill: var(--accent); }
:host([variant="quiet"]) ::slotted(*) { padding-inline: var(--space-3) !important; text-decoration: underline !important; text-decoration-thickness: 0.08em !important; text-underline-offset: 0.25em; }

::slotted(*:focus-visible) { outline: 3px solid var(--focus); outline-offset: 3px; }
::slotted([disabled]), ::slotted([aria-disabled="true"]) { cursor: not-allowed; }
:host([data-disabled]) { opacity: 0.45; }

/* a dab of paint spreads from where the button is pressed */
.press { position: absolute; inset: 0; z-index: 2; border-radius: var(--radius-dab); overflow: hidden; pointer-events: none; }
.dab-press {
  position: absolute; left: var(--x); top: var(--y); inline-size: 12px; block-size: 12px; margin: -6px 0 0 -6px;
  border-radius: 48% 52% 45% 55% / 55% 45% 55% 45%;
  background: var(--on-accent); opacity: 0.28; transform: scale(0);
  animation: art-press calc(var(--dur-wash) * 1.5) var(--ease-settle) forwards;
}
:host([variant="secondary"]) .dab-press, :host([variant="quiet"]) .dab-press { background: var(--accent); opacity: 0.16; }
@keyframes art-press { 0% { transform: scale(0); opacity: 0.32; } 55% { opacity: 0.26; } 100% { transform: scale(var(--s, 20)); opacity: 0; } }
/* Two drips of the button's paint, drawn by the brush engine like every other drip in
   Gesso. Each hangs behind a shutter that opens downwards on hover or keyboard focus. */
.drips { position: absolute; inset: calc(100% - 2px) 0 auto; block-size: 0; pointer-events: none; }
.drip {
  position: absolute; inset-block-start: 0; left: var(--x); overflow: visible;
  clip-path: inset(0 -6px 100% -6px);
  transition: clip-path var(--dur-dab) var(--ease-brush);
}
.drip path { fill: var(--fill); }
:host([data-keyfocus]:not([data-disabled])) .drip {
  clip-path: inset(0 -6px -8px -6px);
  transition: clip-path var(--dur-drip) var(--ease-drip) var(--delay);
}
@media (hover: hover) and (pointer: fine) {
  :host(:hover:not([data-disabled])) .drip {
    clip-path: inset(0 -6px -8px -6px);
    transition: clip-path var(--dur-drip) var(--ease-drip) var(--delay);
  }
}
:host([variant="secondary"]) .drips, :host([variant="quiet"]) .drips, :host([nodrip]) .drips { display: none; }
@media (prefers-reduced-motion: reduce) { .drips, .press { display: none; } .blob { transition: none; } ::slotted(*) { transition: none !important; } }
`;

/**
 * <art-button> — styles a real <button> or <a> as a dab of paint.
 * Wrap the native element; it keeps its semantics, focus, forms and keyboard behaviour.
 *
 *   <art-button><button type="submit">Send message</button></art-button>
 *   <art-button variant="secondary"><a href="/work">See my work</a></art-button>
 *
 * Attributes
 *   variant  "primary" (default) | "secondary" | "quiet"
 *   size     "s" | "m" (default) | "l"
 *   nodrip   turn off the drip on hover
 */
const css = sheet(styles);

class ArtButton extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [css];
  }
  connectedCallback() {
    const seed = seedFrom(this.textContent.trim(), 5);
    const r = rng(seed);
    const drips = Array.from({ length: 2 }, (_, i) => {
      const left = 22 + i * 38 + r() * 18, w = 5 + r() * 4, len = 12 + r() * 10;
      const id = `b${seed}-${i}`;
      return `<svg class="drip" style="--x:${left.toFixed(1)}%;--delay:${(i * 120 + r() * 80).toFixed(0)}ms" width="${w.toFixed(1)}" height="${len.toFixed(1)}" viewBox="0 0 ${w.toFixed(1)} ${len.toFixed(1)}" focusable="false">
        <defs>${roughFilter(id, seed + i, 1.2, 0.09)}</defs><path d="${dripShape(w, len)}" filter="url(#${id})"/></svg>`;
    }).join('');
    this.shadowRoot.innerHTML = `<span class="paint" aria-hidden="true"><span class="blob"></span></span><slot></slot><span class="press" aria-hidden="true"></span><span class="drips" aria-hidden="true">${drips}</span>`;
    const el = this.firstElementChild;
    // The paint has to cover the corners, so it is sized to the button's diagonal. It is centred
    // on the host, and the new ink of the label has to be too: the stylesheet is told how far
    // the middle of the host is from the middle of the control, which is nothing when the
    // control fills the host.
    const size = () => {
      const b = this.getBoundingClientRect();
      this.style.setProperty('--d', `${Math.ceil(Math.hypot(b.width, b.height) * 1.15)}px`);
      if (!el) return;
      const c = el.getBoundingClientRect();
      this.style.setProperty('--ink-x', `${(b.left + b.width / 2 - c.left - c.width / 2).toFixed(2)}px`);
      this.style.setProperty('--ink-y', `${(b.top + b.height / 2 - c.top - c.height / 2).toFixed(2)}px`);
    };
    const sized = new ResizeObserver(size);
    sized.observe(this);
    if (el) sized.observe(el);
    // What the stylesheet has to know about the control: a disabled one never fills, and a
    // label with an emoji in it changes colour all at once (see "the ink of the label" there).
    // The test takes every pictograph for one, also those a font may draw as a plain sign:
    // a label wrongly taken for one only loses the letter-by-letter change.
    const sync = () => {
      this.toggleAttribute('data-disabled', !!el && (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true'));
      this.toggleAttribute('data-emoji', !!el && /\p{Extended_Pictographic}/u.test(el.textContent));
    };
    if (el) new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['disabled', 'aria-disabled'], childList: true, characterData: true, subtree: true });
    sync();
    // Focus from the keyboard fills the button as hover does; focus a click left behind doesn't.
    // A key pressed on a button that a click focused shows the outline from then on, so ask again.
    const keyfocus = () => this.toggleAttribute('data-keyfocus', !!this.querySelector(':focus-visible'));
    this.addEventListener('focusin', keyfocus);
    this.addEventListener('keyup', keyfocus);
    this.addEventListener('focusout', () => this.removeAttribute('data-keyfocus'));
    this.addEventListener('pointerdown', (e) => this.press(e));
    this.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') this.press(); });
  }

  /** Decoration only: the click itself is never delayed. */
  press(e) {
    const box = this.getBoundingClientRect();
    const x = e ? e.clientX - box.left : box.width / 2, y = e ? e.clientY - box.top : box.height / 2;
    const dab = document.createElement('span');
    dab.className = 'dab-press';
    dab.style.setProperty('--x', `${x}px`); dab.style.setProperty('--y', `${y}px`);
    dab.style.setProperty('--s', String(Math.ceil((Math.hypot(box.width, box.height) * 2) / 12)));
    dab.addEventListener('animationend', () => dab.remove());
    this.shadowRoot.querySelector('.press').append(dab);
  }
}

define('art-button', ArtButton);
export { ArtButton };
