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
    // the paint blob has to cover the corners, so size it to the button's diagonal
    const size = () => { const b = this.getBoundingClientRect(); this.style.setProperty('--d', `${Math.ceil(Math.hypot(b.width, b.height) * 1.15)}px`); };
    new ResizeObserver(size).observe(this);
    // mirror the native disabled state so a disabled button never fills
    const el = this.firstElementChild;
    const syncDisabled = () => this.toggleAttribute('data-disabled', !!el && (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true'));
    if (el) new MutationObserver(syncDisabled).observe(el, { attributes: true, attributeFilter: ['disabled', 'aria-disabled'] });
    syncDisabled();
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
