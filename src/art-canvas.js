import { strokePath, roughFilter, paint, rng, seedFrom, PIGMENTS, sheet, define } from './brush.js';
import styles from './art-canvas.css' with { type: 'text' };

/**
 * <art-canvas> — a stretched canvas for a project, post or case study.
 * Put an image in slot="media", or leave it out and the canvas paints its own study.
 * The link in the card's heading becomes the card's target: clicking anywhere on the canvas
 * follows it, while keyboard and screen reader users get one clean link. Any other link inside
 * (a name in the credits, a source) stays an ordinary link, and a card whose heading has no
 * link is not a link at all. To point the card at a link outside the heading, mark that link
 * with data-card-link.
 *
 *   <art-canvas pigment="complement">
 *     <h3><a href="/work/solid-notes">Solid notes</a></h3>
 *     <p>A notes app that keeps your data in your own pod.</p>
 *   </art-canvas>
 *
 * Attributes
 *   pigment  main colour of the painted study (default: brand)
 *   seed     changes the painted study
 *   wet      mark as work in progress: shows a "Still wet" tag
 *   bare     no painted study when there is no image: a text-only canvas
 */
const css = sheet(styles);

class ArtCanvas extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [css];
  }
  connectedCallback() {
    const seed = seedFrom(this.getAttribute('seed') ?? this.textContent.trim().slice(0, 40), 9);
    const hasMedia = !!this.querySelector(':scope > [slot="media"]');
    this.shadowRoot.innerHTML = `
      <div class="media${hasMedia ? ' has-image' : ''}" part="media"><slot name="media">${hasMedia || this.hasAttribute('bare') ? '' : this.study(seed)}</slot></div>
      <div class="body" part="body"><slot></slot></div>
      ${this.hasAttribute('wet') ? '<span class="wet">Still wet</span>' : ''}`;
    const link = this.querySelector('a[href][data-card-link], :is(h1, h2, h3, h4, h5, h6) a[href]');
    if (link) {
      this.setAttribute('data-linked', '');
      this.addEventListener('click', (e) => {
        if (e.target.closest('a, button, input, select, textarea, summary')) return;
        if (getSelection()?.toString()) return; // let people select text
        link.click();
      });
    }
  }

  /** A small abstract painting: three strokes in the main pigment and two supporting ones. */
  study(seed) {
    const r = rng(seed);
    const main = this.getAttribute('pigment') || 'brand';
    const others = PIGMENTS.filter((p) => p !== main);
    const pick = () => others[Math.floor(r() * others.length)];
    const strokes = [
      [main, 0.12, 0.2, 0.9, 0.24], [main, 0.3, 0.48, 0.75, 0.2], [pick(), 0.05, 0.7, 0.6, 0.14],
      [main, 0.45, 0.78, 0.5, 0.12], ['partner', 0.6, 0.12, 0.3, 0.1],
    ].map(([p, x, y, w, h], i) => {
      const W = 400 * w, H = 300 * h, rot = (r() - 0.5) * (i === 4 ? 70 : 26);
      return `<g transform="translate(${400 * x} ${300 * y}) rotate(${rot.toFixed(1)})"><path d="${strokePath(W, H, seed + i)}" fill="${paint(p)}" filter="url(#s${seed})" opacity="${(0.85 + r() * 0.15).toFixed(2)}"/></g>`;
    }).join('');
    return `<svg class="study" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>${roughFilter(`s${seed}`, seed, 5, 0.035)}</defs>${strokes}</svg>`;
  }
}

define('art-canvas', ArtCanvas);
export { ArtCanvas };
