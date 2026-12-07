// Scripts for the Gesso documentation site only. Not part of the system.

// Show each demo's markup underneath it, captured before the components upgrade.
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
// Play the motion curves on request.
document.getElementById('motion-play').addEventListener('click', () => {
  const m = document.getElementById('motion-demo');
  m.removeAttribute('data-play'); void m.offsetWidth; m.setAttribute('data-play', '');
});
// Animation demos: run the drip again, pick a chip.
document.getElementById('drip-replay').addEventListener('click', () => document.getElementById('drip-demo').replay());
const rail = document.getElementById('rail-demo');
rail.querySelectorAll('a').forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); rail.select(i); }));
customElements.whenDefined('art-railnav').then(() => requestAnimationFrame(() => rail.select(0)));
// Pigment chips follow the chosen theme.
import('../components/themes.js').then(({ THEMES }) => {
  const box = document.getElementById('theme-swatches');
  const roles = { brand: 'the brand', partner: 'the partner', complement: 'the complement' };
  const draw = () => {
    const id = document.documentElement.dataset.theme || THEMES[0].id;
    const t = THEMES.find((x) => x.id === id) || THEMES[0];
    box.innerHTML = Object.entries(roles).map(([k, r]) => `<art-swatch token="--pigment-${k}" name="${t.pigments[k].name}" code="${t.pigments[k].code}, ${r}"></art-swatch>`).join('');
  };
  draw();
  document.addEventListener('gesso:themechange', draw);
});
// The browser's own bar wears the header's paint: on a phone it takes its colour from
// <meta name="theme-color">. The header changes paint as the page scrolls, and with the theme
// and the scheme, so the meta follows the header. The colour is drawn and read back, because
// the header's is in OKLCH and the meta is surest of a plain hex.
{
  const header = document.querySelector('art-header');
  const meta = document.querySelector('meta[name="theme-color"]');
  const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  dot.canvas.width = dot.canvas.height = 1;
  let worn = '';
  const tint = () => {
    const paint = getComputedStyle(header).backgroundColor;
    if (paint === worn) return;
    worn = paint;
    dot.fillStyle = paint;
    dot.fillRect(0, 0, 1, 1);
    const [r, g, b] = dot.getImageData(0, 0, 1, 1).data;
    meta.content = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  };
  new MutationObserver(tint).observe(header, { attributes: true, attributeFilter: ['data-paint', 'style'] });
  new MutationObserver(tint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-scheme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tint);
  tint();
}
