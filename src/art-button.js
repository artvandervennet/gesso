import { rng, seedFrom, dripShape, roughFilter, sheet, define } from './brush.js';
import styles from './art-button.css' with { type: 'text' };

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
