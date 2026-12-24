// Generated from src/gitflow.js by scripts/build-components.mjs. Do not edit: change the source and run "npm run components".
import { rng, seedFrom, paint, roughFilter, reducedMotion, ON_WALL } from './brush.js';

/**
 * paintGitflow(el) — draws a timeline as a painted git graph.
 * Write an ordinary ordered list in an element with the class gitflow. Each item says which
 * branch it was committed to; the function paints the branches, forks and merges beside it
 * and reveals them as you scroll. css/layout.css lays the list out.
 *
 * Write it newest first, like git log, and say so with newestFirst.
 *
 *   <div class="gitflow">
 *     <ol>
 *       <li data-branch="work/bouwflow" data-open data-current>…</li>  ← still running: runs off the top
 *       <li data-branch="side/solid">…</li>                           ← newest commit: merges into main above it
 *       <li data-branch="side/solid" data-pigment="complement"><time>2024</time>…</li>
 *       <li data-branch="main"><time>2018</time><h3>Started studying</h3>…</li>
 *     </ol>
 *   </div>
 *
 *   const stop = paintGitflow(document.querySelector('.gitflow'), { newestFirst: true });
 *
 * Call what it returns when the list leaves the page.
 *
 * Item attributes
 *   data-branch   branch name, shown as a label (default "main")
 *   data-pigment  colour for the branch, set on any one of its items
 *   data-open     the branch is still going: it runs off the end instead of merging
 *                 (off the top when newest first, off the bottom otherwise)
 *   data-current  marks the commit you are at now (gets a ring)
 *
 * Options
 *   seed         changes the brushwork
 *   still        draw everything at once, no scroll reveal
 *   newestFirst  the list runs from newest to oldest, like git log: a branch forks below its
 *                last item and merges above its first, and an open branch runs off the top
 *
 * The list stays a list: the graph is aria-hidden, and branch names are inserted as visible text.
 */
const f = (n) => Math.round(n * 10) / 10;
// What is drawn above the first row: the end of a line that runs off the top, and the ring
// around a first commit that is the current one. The reveal's mask starts that much higher.
const ABOVE = 24;

export function paintGitflow(el, { seed, still = false, newestFirst: newest = false } = {}) {
  const list = el.querySelector(':scope > ol, :scope > ul');
  if (!list) return () => {};
  let rows = [], lanes = new Map(), count = 1, wet = null, tall = 0, dry = 0, raf = 0;

  /** Work out branches, their lanes and colours from the list. */
  function model() {
    const items = [...list.children];
    const branches = new Map();
    const spare = ON_WALL.filter((p) => p !== 'brand');
    let sides = 0; // side branches so far: each takes the next spare pigment
    items.forEach((li, i) => {
      const name = li.dataset.branch || 'main';
      if (!branches.has(name)) {
        branches.set(name, {
          name, first: i, last: i, open: false,
          pigment: li.dataset.pigment || (name === 'main' ? 'accent' : spare[sides % spare.length]),
        });
        if (name !== 'main') sides += 1;
      }
      const b = branches.get(name);
      if (li.dataset.pigment) b.pigment = li.dataset.pigment;
      b.last = i;
      if (li.hasAttribute('data-open')) b.open = true;
    });
    // first-fit lane assignment: a lane is free again once its branch has merged
    const lanesEnd = [Infinity]; // lane 0 is main, forever
    const side = [...branches.values()].filter((b) => b.name !== 'main');
    if (branches.has('main')) branches.get('main').lane = 0;
    // newest first, an open branch holds its lane from the very top, so those are placed first
    if (newest) side.sort((a, b) => Number(b.open) - Number(a.open));
    for (const b of side) {
      const from = newest && b.open ? 0 : b.first;
      let lane = lanesEnd.findIndex((end, k) => k > 0 && end < from);
      if (lane === -1) { lane = lanesEnd.length; lanesEnd.push(0); }
      lanesEnd[lane] = b.open && !newest ? Infinity : b.last;
      b.lane = lane;
    }
    rows = items;
    lanes = branches;
    count = lanesEnd.length;
    el.style.setProperty('--lanes', String(count));
  }

  /** Put the date and branch name on one meta line, as real text. */
  function labels() {
    for (const li of rows) {
      if (li.querySelector('.gitflow-branch')) continue;
      const b = lanes.get(li.dataset.branch || 'main');
      const meta = document.createElement('div');
      meta.className = 'gitflow-meta';
      const time = li.querySelector(':scope > time, :scope > .when');
      if (time) meta.append(time);
      const code = document.createElement('code');
      code.className = 'gitflow-branch';
      code.textContent = b.name;
      code.style.setProperty('--c', paint(b.pigment));
      meta.append(code);
      li.prepend(meta);
    }
  }

  function draw() {
    const paintSeed = seedFrom(seed, 4);
    const r = rng(paintSeed);
    const lane = parseFloat(getComputedStyle(el).getPropertyValue('--lane')) * parseFloat(getComputedStyle(document.documentElement).fontSize) || 26;
    const x = (l) => 14 + l * lane;
    const H = el.offsetHeight;
    const W = x(count - 1) + 20;
    // Measured from the element's own top edge, whatever stands between the two: offsetTop
    // counts from the nearest positioned ancestor, which is not always the element.
    const top = el.getBoundingClientRect().top;
    const y = (i) => f(rows[i].getBoundingClientRect().top - top + 13); // aligned with the meta line
    const bend = Math.min(56, lane * 2.4);

    const paths = [], dabs = [];
    const brush = (d, color, width) => {
      paths.push(`<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
      // dry-brush streak along the stroke: canvas showing through
      paths.push(`<path d="${d}" stroke="var(--surface)" stroke-width="${f(width * 0.22)}" fill="none" stroke-dasharray="${f(8 + r() * 30)} ${f(14 + r() * 40)}" stroke-dashoffset="${f(r() * 40)}" opacity=".6"/>`);
    };

    const main = lanes.get('main');
    const lastMain = main ? y(main.last) : 0;
    const anyOpenBelow = !newest && [...lanes.values()].some((b) => b.open);
    brush(`M${x(0)} ${f(y(0) - 18)} V${f(anyOpenBelow ? H : lastMain)}`, paint(main?.pigment || 'accent'), 7);

    for (const b of lanes.values()) {
      if (b.name === 'main') continue;
      const bx = x(b.lane), y0 = y(b.first), y1 = y(b.last);
      const forkAt = Math.max(y(0), y0 - bend - 12);
      // newest first, a branch that is still going starts at the top edge instead of joining main
      let d = newest && b.open
        ? `M${bx} ${f(y(0) - 18)} V${f(y1)}`
        : `M${x(0)} ${f(forkAt)} C${x(0)} ${f(forkAt + bend * 0.55)} ${bx} ${f(y0 - bend * 0.55 - 12)} ${bx} ${f(y0 - 12)} V${f(y1)}`;
      if (b.open && !newest) d += ` V${f(H)}`;
      else {
        const m = y1 + 14;
        d += ` C${bx} ${f(m + bend * 0.45)} ${x(0)} ${f(m + bend * 0.55)} ${x(0)} ${f(m + bend)}`;
      }
      brush(d, paint(b.pigment), 5.5);
    }

    rows.forEach((li, i) => {
      const b = lanes.get(li.dataset.branch || 'main');
      const cx = x(b.lane), cy = y(i), s = b.lane === 0 ? 10 : 8.5;
      // an imperfect dab of paint, not a perfect circle
      const k = () => f(s * (0.85 + r() * 0.3));
      const blob = `M${cx - k()} ${cy} C${cx - k()} ${cy - k()} ${cx + k()} ${cy - k()} ${cx + k()} ${cy} C${cx + k()} ${cy + k()} ${cx - k()} ${cy + k()} ${cx - k()} ${cy}Z`;
      if (li.hasAttribute('data-current')) dabs.push(`<circle cx="${cx}" cy="${cy}" r="${s + 6}" fill="none" stroke="${paint(b.pigment)}" stroke-width="2" opacity=".55"/>`);
      dabs.push(`<path d="${blob}" fill="${paint(b.pigment)}" stroke="var(--surface)" stroke-width="2.5" paint-order="stroke"/>`);
    });

    const id = `gf${paintSeed}`;
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <defs>
        ${roughFilter(id, paintSeed, 2.2, 0.04)}
        <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".95" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
        <mask id="${id}m" maskUnits="userSpaceOnUse" x="-20" y="${-ABOVE}" width="${W + 40}" height="${H + ABOVE}">
          <rect class="wet" x="-20" y="${-ABOVE}" width="${W + 40}" height="${H + ABOVE}" fill="url(#${id}f)"/>
        </mask>
      </defs>
      <g mask="url(#${id}m)"><g filter="url(#${id})">${paths.join('')}</g>${dabs.join('')}</g>`;
    wet = svg.querySelector('.wet');
    tall = H;
    reveal();
  }

  /** Paint down the graph as the list scrolls through the viewport. */
  function reveal() {
    if (!wet) return;
    if (still || reducedMotion()) { wet.setAttribute('height', tall + ABOVE); return; }
    const rect = el.getBoundingClientRect();
    const painted = Math.max(0, Math.min(tall, innerHeight * 0.7 - rect.top));
    dry = Math.max(dry, painted); // paint doesn't come off when you scroll back up
    wet.setAttribute('height', f(dry + ABOVE));
  }

  model();
  labels();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  el.prepend(svg);
  const resized = new ResizeObserver(draw);
  resized.observe(el);
  const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(reveal); };
  addEventListener('scroll', onScroll, { passive: true });

  return function stop() {
    cancelAnimationFrame(raf);
    resized.disconnect();
    removeEventListener('scroll', onScroll);
    svg.remove();
  };
}
