// Scripts for the Gesso documentation site only. Not part of the system.
import { paintHeader } from '../components/header.js';
import { paintGitflow } from '../components/gitflow.js';
import { colourOf } from '../components/brush.js';
import { THEMES } from '../components/themes.js';

const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// The signature is signed with this year, so the page never shows last year's. The markup's
// year is what a reader sees without JavaScript.
const year = String(new Date().getFullYear());
for (const signature of document.querySelectorAll('.signature[data-year]')) {
  signature.dataset.year = year.slice(-2);
  const words = signature.querySelector('span');
  words.textContent = words.textContent.replace(/\d{4}$/, year);
}

// Show each demo's markup underneath it, captured before artui's elements and the scripts
// below change it.
for (const demo of document.querySelectorAll('.demo[data-code]')) {
  const lines = demo.innerHTML.replace(/^\n+|\s+$/g, '').split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  const pre = document.createElement('pre');
  const code = document.createElement('code');
  code.textContent = lines.map((l) => l.slice(indent)).join('\n').replace(/=""/g, '');
  pre.append(code);
  if (lines.length > 24) {
    const d = document.createElement('details'); d.className = 'api';
    d.innerHTML = '<summary>Show the markup</summary>'; d.append(pre); demo.after(d);
  } else demo.after(pre);
}

// ── The page's own header and its timeline ──────────────────────────────────

const header = document.querySelector('.header');
paintHeader(header);
paintGitflow(document.getElementById('gitflow-demo'), { seed: 'gesso', newestFirst: true });

// ── Themes ──────────────────────────────────────────────────────────────────

// A theme picker is an <artui-option-group> of radios, one per theme. Choosing one sets
// data-theme on <html> and keeps it on this device; the line in <head> reads it back before
// the page paints. Every picker on the page shows the same choice.
const THEME_KEY = 'gesso-theme';
const theme = () => THEMES.find((t) => t.id === root.dataset.theme) || THEMES[0];
const pickers = [...document.querySelectorAll('.theme-picker')];

for (const picker of pickers) {
  for (const radio of picker.querySelectorAll('input[type="radio"]')) {
    const t = THEMES.find((x) => x.id === radio.value);
    if (!t) continue;
    // the theme's three pigments as dabs, and its paints as a strip
    const dabs = document.createElement('span');
    dabs.className = 'theme-dabs';
    dabs.setAttribute('aria-hidden', 'true');
    dabs.innerHTML = ['brand', 'partner', 'complement'].map((k) => `<span style="--c: ${t.pigments[k].hex}"></span>`).join('');
    const strip = document.createElement('span');
    strip.className = 'theme-strip';
    strip.setAttribute('aria-hidden', 'true');
    strip.innerHTML = [t.deep, ...t.paints].map((c) => `<span style="--c: ${c}"></span>`).join('');
    radio.closest('label').append(dabs, strip);
    radio.title = t.description;
  }
  picker.addEventListener('change', (e) => {
    if (!e.target.matches('input[type="radio"]') || !e.target.checked) return;
    root.dataset.theme = e.target.value;
    try { localStorage.setItem(THEME_KEY, e.target.value); } catch {}
  });
}

function showTheme() {
  const id = theme().id;
  for (const picker of pickers) {
    for (const radio of picker.querySelectorAll('input[type="radio"]')) radio.checked = radio.value === id;
  }
}

// ── Swatches ────────────────────────────────────────────────────────────────

// A swatch is a button that documents one colour token: <button class="swatch"
// data-token="--neutral-50" data-code="Gesso">50</button>. It shows the colour, its hex value
// in the current theme and scheme and its contrast with the page and with the ink. Pressing
// it copies var(--token).
const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
dot.canvas.width = dot.canvas.height = 1;
function rgbOf(colour) {
  dot.clearRect(0, 0, 1, 1);
  dot.fillStyle = '#000'; dot.fillStyle = colour; dot.fillRect(0, 0, 1, 1);
  return [...dot.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}
const hexOf = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

let say = null; // artui's toast(), once its elements have loaded

function swatch(button) {
  const { token, code = '' } = button.dataset;
  const name = button.textContent.trim();
  const part = (cls, text = '') => { const el = document.createElement('span'); el.className = cls; el.textContent = text; return el; };
  const paint = part('swatch-paint');
  const label = part('swatch-label'), meta = part('swatch-meta'), hex = part('swatch-hex'), ratios = part('swatch-ratios');
  if (code) meta.append(part('swatch-code', code));
  meta.append(part('swatch-token', token), hex);
  label.append(part('swatch-name', name), meta, ratios);
  button.replaceChildren(paint, label);
  button.style.setProperty('--c', `var(${token})`);
  button.addEventListener('click', async () => {
    const value = `var(${token})`;
    try { await navigator.clipboard.writeText(value); say?.success(`Copied ${value}`); }
    catch { say?.info(value, { description: 'This page may not write to the clipboard. Copy it from here.' }); }
  });
  return () => {
    // colourOf, not the token's own value: after dark that is light-dark(…), which a canvas can't read.
    // Measured in the paint, which keeps its colours under forced colours.
    const [c, surface, ink] = [token, '--surface', '--ink'].map((t) => rgbOf(colourOf(paint, t)));
    hex.textContent = hexOf(c);
    ratios.replaceChildren(part('', `${contrast(c, surface).toFixed(1)}:1 on page`), part('', `${contrast(c, ink).toFixed(1)}:1 with ink`));
    button.setAttribute('aria-label', `${name}, ${hexOf(c)}. Copy ${`var(${token})`}`);
  };
}

const measures = [...document.querySelectorAll('.swatch')].map(swatch);
let pigmentMeasures = [], shown = '';

// The three pigments of the chosen theme, as swatches.
function showPigments() {
  const t = theme();
  if (t.id === shown) return;
  shown = t.id;
  const roles = { brand: 'the brand', partner: 'the partner', complement: 'the complement' };
  const buttons = Object.entries(roles).map(([k, role]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.dataset.token = `--pigment-${k}`;
    button.dataset.code = `${t.pigments[k].code}, ${role}`;
    button.textContent = t.pigments[k].name;
    return button;
  });
  document.getElementById('theme-swatches').replaceChildren(...buttons);
  pigmentMeasures = buttons.map(swatch);
}

// ── The browser's own bar ───────────────────────────────────────────────────

// On a phone the browser's bar takes its colour from <meta name="theme-color">. The header
// changes paint as the page scrolls, and with the theme and the scheme, so the meta follows
// the header. The colour is drawn and read back, because the header's is in OKLCH and the
// meta is surest of a plain hex.
const meta = document.querySelector('meta[name="theme-color"]');
let worn = '';
function tint() {
  const paint = getComputedStyle(header).backgroundColor;
  if (paint === worn) return;
  worn = paint;
  meta.content = hexOf(rgbOf(paint));
}
new MutationObserver(tint).observe(header, { attributes: true, attributeFilter: ['data-paint', 'style'] });

// Everything that shows a colour of the theme or the scheme, drawn again when either changes.
function recolour() {
  showTheme();
  showPigments();
  requestAnimationFrame(() => { for (const measure of [...measures, ...pigmentMeasures]) measure(); tint(); });
}
new MutationObserver(recolour).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-scheme', 'class'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour);
recolour();

// ── The rail ────────────────────────────────────────────────────────────────

// Section navigation drawn as a git branch: <nav class="railnav"> around a list of links. The
// stylesheet draws a dab beside each link and the lane between them; this marks the link to
// the section in view with aria-current="location" and says how far the lane is painted.
// Returns select(index), for a rail that is driven by something other than the scroll.
function rail(nav, { spy = true } = {}) {
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  let current = -1;
  const layout = () => {
    const box = nav.getBoundingClientRect();
    const ys = links.map((a) => { const r = a.getBoundingClientRect(); return r.top - box.top + r.height / 2; });
    nav.style.setProperty('--rail-top', `${ys[0]}px`);
    nav.style.setProperty('--rail-length', `${ys.at(-1) - ys[0]}px`);
    nav.style.setProperty('--rail-progress', `${current < 0 ? 0 : ys[current] - ys[0]}px`);
  };
  const select = (i) => {
    if (i === current) return;
    current = i;
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    layout();
  };
  new ResizeObserver(layout).observe(nav);
  if (spy) {
    // The link to the last heading that has passed the upper part of the viewport. Headings
    // are thin, so this is worked out from where they are, not from which one is in view.
    const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    let raf = 0;
    const find = () => select(targets.findLastIndex((t) => t && t.getBoundingClientRect().top < innerHeight * 0.4));
    addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(find); }, { passive: true });
    find();
  }
  return select;
}

rail(document.getElementById('rail-components'));
// The demo in Animation goes nowhere: a press selects.
{
  const nav = document.getElementById('rail-demo');
  const select = rail(nav, { spy: false });
  nav.querySelectorAll('a').forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); select(i); }));
  select(0);
}

// ── Animation demos ─────────────────────────────────────────────────────────

// Play the motion curves on request.
document.getElementById('motion-play').addEventListener('click', () => {
  const m = document.getElementById('motion-demo');
  m.removeAttribute('data-play'); void m.offsetWidth; m.setAttribute('data-play', '');
});

// The drip demo runs when it scrolls into view and again on request. A drip's run starts with
// a wait, each drip its own; the demo starts where the first one is about to move.
{
  const drip = document.getElementById('drip-demo');
  const run = () => {
    for (const animation of drip.getAnimations()) {
      const { duration } = animation.effect.getComputedTiming();
      animation.cancel();
      animation.play();
      animation.currentTime = duration * 0.38;
    }
  };
  document.getElementById('drip-replay').addEventListener('click', run);
  const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { run(); seen.disconnect(); } }, { threshold: 1 });
  seen.observe(drip);
}

// data-animate paints a stroke or the signature in when the page loads. Further down the page
// that is before anyone sees it, so there the attribute waits until the element scrolls in.
if (!still.matches) {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.setAttribute('data-animate', '');
      seen.unobserve(entry.target);
    }
  }, { threshold: 0.6 });
  for (const el of document.querySelectorAll('[data-animate]')) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.removeAttribute('data-animate');
    seen.observe(el);
  }
}

// ── artui ───────────────────────────────────────────────────────────────────

// The elements themselves, built by scripts/build-artui-demo.mjs. Loaded here and not at the
// top, so the demos' markup above is captured as it was written.
import('./artui-demo.js').then(({ toast }) => {
  say = toast;
  document.getElementById('at-save').addEventListener('click', () => toast.success('Sketch saved.', {
    description: 'It is with your drafts.',
    action: { label: 'Undo', onAction: () => toast.info('The sketch is back as it was.') },
  }));
  document.getElementById('at-send').addEventListener('click', () => toast.error('The printer is not answering.', {
    description: 'Check that it is on, then send the sketch again.',
  }));
});
// A slider says its value in words a screen reader can read: a price in euros, the rest in per cent.
for (const input of document.querySelectorAll('#artui artui-slider > input')) {
  input.addEventListener('input', () => {
    input.setAttribute('aria-valuetext', input.name.endsWith('price') ? `€${input.value}` : `${input.value}%`);
  });
}
