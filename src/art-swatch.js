import { sheet, define, colourOf } from './brush.js';
import styles from './art-swatch.css' with { type: 'text' };

/**
 * <art-swatch> — a paint chip that documents one colour token.
 * Shows the colour, its pigment code, its hex value in the current theme and its contrast
 * against the page. Activating the chip copies `var(--token)`.
 *
 *   <art-swatch token="--pigment-brand" name="Brand"></art-swatch>
 *
 * Attributes
 *   token  CSS custom property (required)
 *   name   display name; defaults to the token
 *   code   pigment code or short note
 *   size   "s" for a compact chip
 */
const css = sheet(styles);

const ctx = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  return c.getContext('2d', { willReadFrequently: true });
})();

function rgbOf(color) {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000'; ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1);
  return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = (rgb) => '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('');

class ArtSwatch extends HTMLElement {
  #off = [];
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [css];
  }
  connectedCallback() {
    const token = this.getAttribute('token');
    const name = this.getAttribute('name') || token;
    const code = this.getAttribute('code') || '';
    this.shadowRoot.innerHTML = `
      <button type="button" part="chip">
        <span class="paint" style="--c: var(${token})"><span class="toast" role="status" aria-live="polite"></span></span>
        <span class="label">
          <span class="name">${name}</span>
          <span class="meta">${code ? `<span>${code}</span>` : ''}<span class="token">${token}</span><span class="hex"></span></span>
          <span class="ratios"></span>
        </span>
      </button>`;
    const btn = this.shadowRoot.querySelector('button');
    btn.setAttribute('aria-label', `${name}. Copy var(${token})`);
    btn.addEventListener('click', () => this.copy());
    this.measure();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const re = () => requestAnimationFrame(() => this.measure());
    mq.addEventListener('change', re);
    const events = ['gesso:themechange', 'gesso:schemechange'];
    events.forEach((e) => document.addEventListener(e, re));
    this.#off = [() => mq.removeEventListener('change', re), () => events.forEach((e) => document.removeEventListener(e, re))];
  }
  disconnectedCallback() { this.#off.forEach((f) => f()); }

  measure() {
    // colourOf, not the token's own value: after dark that is light-dark(…), which a canvas can't read
    const [c, surface, ink] = [this.getAttribute('token'), '--surface', '--ink'].map((token) => rgbOf(colourOf(this, token)));
    const onSurface = contrast(c, surface), withInk = contrast(c, ink);
    this.shadowRoot.querySelector('.hex').textContent = hex(c);
    this.shadowRoot.querySelector('.ratios').innerHTML =
      `<span title="Contrast against the page background">${onSurface.toFixed(1)}:1 on page</span>` +
      `<span title="Contrast with the body text colour">${withInk.toFixed(1)}:1 with ink</span>`;
  }

  async copy() {
    const toast = this.shadowRoot.querySelector('.toast');
    const value = `var(${this.getAttribute('token')})`;
    try { await navigator.clipboard.writeText(value); toast.textContent = 'Copied'; }
    catch { toast.textContent = value; }
    toast.setAttribute('data-show', '');
    clearTimeout(this._t);
    this._t = setTimeout(() => toast.removeAttribute('data-show'), 1600);
  }
}

define('art-swatch', ArtSwatch);
export { ArtSwatch };
