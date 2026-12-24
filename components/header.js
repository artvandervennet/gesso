// Generated from src/header.js by scripts/build-components.mjs. Do not edit: change the source and run "npm run components".
/**
 * paintHeader(header) — paints a sticky page header as the page scrolls under it.
 *
 * The header is page markup, and its navigation is artui's:
 *
 *   <header class="header" data-paint="deep">
 *     <a class="wordmark" href="#top">Art Van der Vennet</a>
 *     <artui-nav spy>
 *       <nav aria-label="Sections">
 *         <button type="button" commandfor="sections" command="--toggle">Menu</button>
 *         <ul id="sections">
 *           <li><a href="#about">About</a></li>
 *           <li><a href="#work">Work</a></li>
 *         </ul>
 *       </nav>
 *     </artui-nav>
 *     <div class="actions">…</div>
 *   </header>
 *
 * css/artui.css lays it out and draws it. <artui-nav> folds the links under the "Menu" button
 * on a small screen and marks the link to the section you are reading. What is left is what
 * only a script can work out, and that is this function:
 *
 * A page is a stack of painted bands (every top-level element with data-paint). The header
 * wears the paint of the band above the one you are reading, so it looks like the previous
 * section is still dripping onto this one. While a section boundary passes behind the header,
 * the new paint comes up through it as a soft blend, in step with the scroll, mixed in OKLCH
 * so it never goes grey.
 *
 * The first band (the hero) ends in a .drip. When the hero scrolls away, the header takes
 * those same drips along on its bottom edge, and leaves them behind on the hero when you
 * scroll back up. Every later band repaints the header, and fresh paint drips again. The
 * drips never hang into the next band: as that band comes up they get shorter, all together.
 *
 * On a home page the hero's title can be the site's name. Mark it with data-wordmark (or each
 * of its lines, when it takes more than one) and it flies up into the wordmark's place as you
 * scroll, where the header's own wordmark takes over.
 *
 * Call it once the header is in the page, and call what it returns when the header leaves:
 *
 *   const stop = paintHeader(document.querySelector('.header'));
 *
 * Options
 *   nodrip  never carry the drips
 *
 * Everything it works out it hands to the stylesheet as a custom property or an attribute on
 * the header. It adds nothing to the header's own markup, so a framework that renders the
 * header never finds a node it didn't write.
 */

// what the bar's words and controls are drawn in
const ROLES = ['--surface', '--ink', '--ink-muted', '--accent', '--accent-wash', '--on-accent', '--rule', '--focus'];
// what makes a font, for the ruler that finds a baseline
const FONT = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontVariationSettings', 'fontFeatureSettings', 'fontOpticalSizing', 'fontKerning', 'letterSpacing', 'lineHeight'];
// what the flight writes on the title's lines
const FLIGHT = ['translate', 'scale', 'transform-origin', 'opacity', 'position', 'z-index', 'letter-spacing', 'margin-inline-end'];

export function paintHeader(header, { nodrip = false } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, under = -1, coat = null, fresh = '', dripping = false, tall = 0, source = null, again = false;
  let title = [];
  const rest = new Map(), ascents = new Map();

  // A letter and, after it, an empty box that stands on the letter's baseline: ascent() sets a
  // font on it and reads how far the baseline lies under the top of the letter's box. It is a
  // probe, out of sight and outside the header.
  const ruler = document.createElement('span');
  ruler.setAttribute('aria-hidden', 'true');
  ruler.style.cssText = 'position:absolute;inset:0 auto auto 0;inline-size:0;block-size:0;overflow:hidden;visibility:hidden;pointer-events:none;white-space:nowrap';
  const foot = document.createElement('i');
  foot.style.cssText = 'display:inline-block;inline-size:0;block-size:0';
  ruler.append('x', foot);
  document.body.append(ruler);

  const nav = () => header.querySelector('artui-nav');

  /**
   * The painted bands of the page, top to bottom: every data-paint element that isn't inside
   * another and takes room on the page. One that isn't drawn is no band: a <noscript> in a
   * paint, say, which a page puts first in <body> to say that JavaScript is off.
   */
  const bands = () => [...document.querySelectorAll('[data-paint]')]
    .filter((el) => el !== header && !header.contains(el) && !el.parentElement?.closest('[data-paint]') && el.getClientRects().length > 0);

  /**
   * Which band is passing under the header's bottom edge? The header takes the paint of the
   * one before it, so it always stands out against what is directly underneath.
   */
  function update() {
    const all = bands();
    if (!all.length) return;
    const tops = all.map((band) => band.getBoundingClientRect().top);
    const box = header.getBoundingClientRect();
    const open = !!nav()?.hasAttribute('data-open');
    const edge = box.bottom + 1;
    const now = Math.max(0, tops.findLastIndex((top) => top <= edge));
    fly([...all[0].querySelectorAll('[data-wordmark]')], box, open);

    // The repaint follows the scroll. It starts when the boundary of the band under the
    // header's edge reaches that edge, and is done two header heights of scrolling later.
    // Until then the header blends from its old paint (the band two back) at the top into its
    // new one (the band just above the edge) at the bottom, and the blend, one header height
    // tall, travels up through it. Scrolling back up runs the same thing the other way.
    const next = all[Math.max(0, now - 1)], old = all[Math.max(0, now - 2)];
    const done = now === 0 ? 1 : Math.min(1, Math.max(0, (box.bottom - tops[now]) / (box.height * 2)));
    // no half-way paint behind an open menu: it shows whichever paint the blend is nearer to
    const blending = done < 1 && next.dataset.paint !== old.dataset.paint;
    const repainting = blending && !open;
    const paint = (repainting || (blending && done < 0.5) ? old : next).dataset.paint || 'deep';
    if (header.getAttribute('data-paint') !== paint) header.setAttribute('data-paint', paint);

    // a new band under the edge: sort out which drips hang there before colouring them
    if (now !== under) {
      const from = under;
      under = now;
      drip(all, from, repainting);
    }

    const stale = repainting ? getComputedStyle(old).getPropertyValue('--surface') : '';
    const actions = header.querySelector('.actions');
    if (repainting) {
      if (coat !== next) {
        coat = next;
        const style = getComputedStyle(next);
        for (const role of ROLES) header.style.setProperty(`--fresh${role.slice(1)}`, style.getPropertyValue(role));
        fresh = style.getPropertyValue('--surface');
      }
      // The header's own ground lies under the blend, where nobody sees it. A phone's browser
      // reads it all the same: Safari paints the strip above the page, behind the clock, in it.
      // Left on the old paint until the repaint was done, that strip stayed dark over a header
      // that had turned light, and then jumped. So it follows the blend's top edge.
      header.style.setProperty('--header-ground', `color-mix(in oklch, ${fresh} ${(Math.min(1, Math.max(0, done * 2 - 1)) * 100).toFixed(1)}%, ${stale})`);
      // where the blend starts and ends, as fractions of the header's height
      header.style.setProperty('--from', (1 - 2 * done).toFixed(3));
      header.style.setProperty('--to', (2 - 2 * done).toFixed(3));
      // the actions take the new paint's inks in one go, once the blend has passed the middle
      for (const role of ROLES) {
        if (done >= 0.5) actions?.style.setProperty(role, header.style.getPropertyValue(`--fresh${role.slice(1)}`));
        else actions?.style.removeProperty(role);
      }
      header.setAttribute('data-repainting', '');
    } else if (coat) {
      coat = null;
      header.removeAttribute('data-repainting');
      for (const name of ['--header-ground', '--from', '--to']) header.style.removeProperty(name);
      for (const role of ROLES) { header.style.removeProperty(`--fresh${role.slice(1)}`); actions?.style.removeProperty(role); }
    }

    // The drips never hang into the next band. As its top edge comes up towards the header
    // they are cut off at that edge, all together, shorter and shorter, and are gone by the
    // time it arrives. Scrolling back up they come out again the same way.
    if (dripping) {
      const room = now + 1 < tops.length ? Math.max(0, tops[now + 1] - box.bottom) : Infinity;
      const cut = tall - room;
      header.style.setProperty('--drip-cut', cut > 0 ? `${cut.toFixed(1)}px` : '0px');
      // while the header is being repainted they take the colour the blend has at its bottom edge
      if (repainting) header.style.setProperty('--drip-paint', `color-mix(in oklch, ${fresh} ${(Math.min(1, done * 2) * 100).toFixed(1)}%, ${stale})`);
      else header.style.removeProperty('--drip-paint');
    }
  }

  /**
   * Leaving the hero, the header takes the hero's drips along: the very same drips, at the same
   * point in their run, on its own bottom edge, where the hero's just were. Scroll back up and
   * they are left behind on the hero.
   * Crossing into any other band repaints the header, and fresh paint drips again: other
   * drips, each waiting a few seconds before it runs. The old ones are gone by then: update()
   * has shortened them to nothing as the band came up.
   */
  function drip(all, from, repainting) {
    if (nodrip) return;
    if (under === 0) {
      // back at the hero: its drips are its own again
      dripping = false;
      header.removeAttribute('data-dripping');
      header.removeAttribute('data-drips');
      for (const name of ['--drip-height', '--drip-cut', '--drip-paint']) header.style.removeProperty(name);
      source?.removeAttribute('data-carried');
      return;
    }
    source = all[0]?.querySelector('.drip') ?? null;
    const carried = from === 0 && !!source; // straight off the hero
    // same paint as before (the last section and the footer, say): the drips just stay
    if (dripping && !carried && !repainting && under > from) return;

    tall = source?.getBoundingClientRect().height || 64;
    header.style.setProperty('--drip-height', `${tall}px`);
    // The hero's drips are the stylesheet's first set, and the header has been running that
    // same set since the page loaded, out of sight: shown now, it is where the hero's are.
    // Fresh paint is the other set, started again each time: two names for the same run,
    // because an animation only starts again under another name.
    if (carried) header.removeAttribute('data-drips');
    else { again = !again; header.setAttribute('data-drips', again ? 'again' : 'once-more'); }
    dripping = true;
    header.setAttribute('data-dripping', '');
    // the hero's own drips would otherwise slide up behind the header's and show double
    source?.setAttribute('data-carried', '');
  }

  /**
   * The hero's title (data-wordmark) on its way up to become the wordmark. The flight follows
   * the scroll: it starts at the top of the page and ends when the title's own place has gone
   * under the header's bottom edge. On the way the title moves from its own place to the
   * wordmark's and shrinks to the wordmark's size, over the header. Over the last stretch the
   * two swap: first the header's wordmark comes in under the title, then the title fades away
   * over it. One of the two is solid at every moment, so the name never dims. After that the
   * title stays in its place, unseen, so the page keeps its heading for screen readers. With
   * no title to fly, the wordmark is simply there.
   * A title marked line by line flies line by line: each one goes to its own words in the
   * wordmark, so the lines of a long name come together into one on the way up.
   * A big title is set tighter than the small wordmark. On the way up its letters move apart
   * to the wordmark's spacing, so when the two swap, every letter stands where its twin does.
   */
  function fly(lines, box, open) {
    if (lines.length !== title.length || lines.some((line, i) => line !== title[i])) {
      for (const line of title) for (const prop of FLIGHT) line.style.removeProperty(prop);
      title = lines;
      rest.clear();
      ascents.clear();
    }
    const wordmark = header.querySelector('.wordmark');
    if (!lines.length || !wordmark) {
      header.removeAttribute('data-wordmark-away');
      header.style.removeProperty('--wordmark-in');
      return;
    }
    // Where each line is when nothing moves it, to a fraction of a pixel. The flight moves a
    // line and shrinks it about its top left corner, so that corner is where it would be
    // without the flight, plus the move. (offsetTop and offsetLeft are whole pixels: half a
    // pixel out is enough to see the title and the wordmark side by side when they swap.)
    const places = lines.map((line) => {
      const at = line.getBoundingClientRect();
      const [x = 0, y = 0] = (line.style.translate || '0').split(' ').map(parseFloat);
      const top = at.top - y + scrollY, left = at.left - x + scrollX;
      return { top, left, bottom: top + line.offsetHeight };
    });
    const length = Math.max(...places.map((place) => place.bottom)) - box.bottom; // how far you scroll before it is under the header
    const done = length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 1;
    // the last stretch: the title goes, the wordmark comes
    const handover = still.matches ? Math.floor(done) : Math.min(1, Math.max(0, (done - 0.85) / 0.15));
    header.toggleAttribute('data-wordmark-away', handover === 0);
    header.style.setProperty('--wordmark-in', Math.min(1, handover * 2).toFixed(3)); // in over the first half of the swap

    if (still.matches || done === 0 || done === 1) {
      for (const { style } of lines) {
        for (const prop of FLIGHT) if (prop !== 'opacity') style.removeProperty(prop);
        if (done === 1) style.setProperty('opacity', '0'); else style.removeProperty('opacity');
      }
      rest.clear();
      ascents.clear();
      return;
    }
    // What each line has when nothing moves it: its letter-spacing, as a part of its type size,
    // and the margin after it. Read once a flight, before the flight changes either.
    for (const line of lines) {
      if (rest.has(line)) continue;
      const own = getComputedStyle(line);
      rest.set(line, {
        spacing: (parseFloat(own.letterSpacing) || 0) / parseFloat(own.fontSize),
        margin: parseFloat(own.marginInlineEnd) || 0,
        letters: [...line.textContent.trim()].length,
      });
    }
    const targets = landings(lines, wordmark);
    const mark = getComputedStyle(wordmark);
    const small = parseFloat(mark.fontSize);
    const loose = (parseFloat(mark.letterSpacing) || 0) / small; // the wordmark's letter-spacing, the same way
    // From where it stood at the top of the page to the wordmark, in step with the scroll but
    // slower than the page, so it never overshoots. It is there when the hand-over starts, so
    // the two swap in the same place. The page moved it by the scroll; undo that.
    const flown = Math.min(1, done / 0.85);
    lines.forEach((line, i) => {
      const { top, left } = places[i], to = targets[i], s = line.style;
      const big = parseFloat(getComputedStyle(line).fontSize), size = small / big;
      // The letters move apart to the wordmark's spacing. That makes the line wider; the margin
      // takes the extra width back, so nothing beside the line moves and the title can't wrap.
      const was = rest.get(line), wider = (loose - was.spacing) * flown;
      s.setProperty('letter-spacing', `${(was.spacing + wider).toFixed(4)}em`);
      s.setProperty('margin-inline-end', `${(was.margin - wider * was.letters * big).toFixed(2)}px`);
      const x = left + (to.left - left) * flown, y = top + (to.top - top) * flown;
      s.setProperty('transform-origin', '0 0');
      s.setProperty('translate', `${(x - left + scrollX).toFixed(2)}px ${(y - top + scrollY).toFixed(2)}px`);
      s.setProperty('scale', (size ** flown).toFixed(4)); // even steps to the eye: shrinking by a factor, not by an amount
      s.setProperty('opacity', Math.min(1, 2 - handover * 2).toFixed(3)); // out over the second half
      // over the header, except when the open menu hangs there
      if (open) { s.removeProperty('position'); s.removeProperty('z-index'); }
      else { s.setProperty('position', 'relative'); s.setProperty('z-index', '31'); }
    });
  }

  /**
   * Where each line of the title lands: the place for its top left corner that puts its first
   * letter exactly on the same letter of the wordmark. A title in one piece lands on the
   * wordmark's first word. Lines land on their own words: the first on the first word, the
   * next on the word after the first line's last, and so on. A line the wordmark has no
   * words left for lands on the wordmark's corner.
   * Letter on letter, not box on box: the wordmark's box can start with a logo, and the two
   * boxes are not the same height around their letters (their line heights differ).
   * Across, the letters' left edges meet. Down, their baselines meet: see ascent().
   */
  function landings(lines, wordmark) {
    const corner = wordmark.getBoundingClientRect();
    const small = parseFloat(getComputedStyle(wordmark).fontSize);
    // where each word starts, as a text node and how far into it
    const starts = (el) => {
      const words = [], texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node; (node = texts.nextNode());) {
        if (node.parentElement.closest('svg')) continue; // a drawn logo's own text: its <title>, say
        for (const word of node.data.matchAll(/\S+/g)) words.push([node, word.index]);
      }
      return words;
    };
    const letter = ([node, at]) => { // the box of a word's first letter
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + 1);
      return range.getBoundingClientRect();
    };
    const words = starts(wordmark);
    let at = 0;
    return lines.map((line) => {
      const own = starts(line), word = words[at];
      at += line.textContent.trim().split(/\s+/).length;
      if (!word || !own.length) return corner;
      // how far the line's first letter stands inside the line's box, at the wordmark's size.
      // The line is measured as it is now, shrunk by the flight so far; that is taken out.
      const box = line.getBoundingClientRect(), mine = letter(own[0]), twin = letter(word);
      const shrink = small / parseFloat(getComputedStyle(line).fontSize), size = shrink / (parseFloat(line.style.scale) || 1);
      const baseline = twin.top + ascent(word[0].parentElement); // where the wordmark's letters stand
      return {
        left: twin.left - (mine.left - box.left) * size,
        top: baseline - ascent(own[0][0].parentElement) * shrink - (mine.top - box.top) * size,
      };
    });
  }

  /**
   * How far the baseline lies under the top of a letter's box, in the font of the given
   * element. A browser rounds this to whole pixels, each in its own way, so for the same
   * typeface it is not the same share of the type size in the big title as in the small
   * wordmark. Putting the tops of the two letters' boxes together leaves the letters
   * themselves up to a pixel apart; putting the baselines together does not.
   * Measured on the ruler, once per font per flight.
   */
  function ascent(el) {
    const own = getComputedStyle(el), key = FONT.map((prop) => own[prop]).join('|');
    if (!ascents.has(key)) {
      for (const prop of FONT) ruler.style[prop] = own[prop];
      const letter = document.createRange();
      letter.selectNodeContents(ruler.firstChild);
      ascents.set(key, foot.getBoundingClientRect().bottom - letter.getBoundingClientRect().top);
    }
    return ascents.get(key);
  }

  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  // In an app the page under the header changes without a scroll: a route change swaps the bands.
  const resized = new ResizeObserver(schedule);
  resized.observe(document.body);
  // the menu opened or closed, or the links folded
  const marked = new MutationObserver(schedule);
  marked.observe(header, { attributes: true, subtree: true, attributeFilter: ['data-open', 'data-folded'] });
  update();

  return function stop() {
    cancelAnimationFrame(raf);
    removeEventListener('scroll', schedule);
    removeEventListener('resize', schedule);
    resized.disconnect();
    marked.disconnect();
    fly([]);
    ruler.remove();
    source?.removeAttribute('data-carried');
    for (const name of ['data-repainting', 'data-dripping', 'data-drips', 'data-wordmark-away']) header.removeAttribute(name);
    for (const name of ['--header-ground', '--from', '--to', '--drip-height', '--drip-cut', '--drip-paint', '--wordmark-in', ...ROLES.map((role) => `--fresh${role.slice(1)}`)]) header.style.removeProperty(name);
  };
}
