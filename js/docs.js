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
