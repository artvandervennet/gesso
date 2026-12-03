import { rng, seedFrom, paint, sheet, define } from './brush.js';
import styles from './art-tape.css' with { type: 'text' };

/**
 * <art-tape> — a strip of masking tape used as a tag or label.
 * Dark ink on tape in the complement colour.
 *
 *   <art-tape>ActivityPub</art-tape>
 *   <art-tape pigment="brand">Live</art-tape>
 *
 * Attributes
 *   pigment  adds a dab of colour before the text (the text must still say what the colour means)
 *   seed     changes the tear and tilt; defaults to the text
 *   flat     no tilt, for dense lists
 */
const css = sheet(styles);

class ArtTape extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [css]; }
  connectedCallback() {
    const r = rng(seedFrom(this.getAttribute('seed') ?? this.textContent.trim(), 2));
    const j = () => (r() * 3).toFixed(1);
    // torn ends: a zig-zag on the left and right edges
    const left = [0, 25, 50, 75, 100].map((y) => `${j()}% ${y}%`);
    const right = [100, 75, 50, 25, 0].map((y) => `${(100 - Number(j())).toFixed(1)}% ${y}%`);
    this.style.setProperty('--tear', `polygon(${[...left, ...right].join(', ')})`);
    this.style.setProperty('--tilt', `${((r() - 0.5) * 4).toFixed(1)}deg`);
    const pigment = this.getAttribute('pigment');
    this.shadowRoot.innerHTML = `${pigment ? `<span class="dab" style="--dab:${paint(pigment)}" aria-hidden="true"></span>` : ''}<slot></slot>`;
  }
}

define('art-tape', ArtTape);
export { ArtTape };
