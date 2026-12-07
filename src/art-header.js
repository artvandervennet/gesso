import { strokePath, bristles, roughFilter, sheet, define } from './brush.js';
import './art-decor.js'; // the header carries an <art-drip>
import styles from './art-header.css' with { type: 'text' };

/**
 * <art-header> — the sticky page header: a wordmark, the section links, and paint dripping
 * off its bottom edge.
 *
 * A page is a stack of painted bands (every top-level element with data-paint). The header
 * wears the paint of the band above the one you are reading, so it looks like the previous
 * section is still dripping onto this one. The link to the current band gets
 * aria-current="location".
 *
 * The repaint follows the scroll: while a section boundary passes behind the header, the new
 * paint comes up through it as a soft blend, from the bottom edge upwards on the way down the
 * page and from the top edge downwards on the way back up. The two paints are mixed in OKLCH,
 * so the blend never goes grey.
 *
 * The first band (the hero) ends in an <art-drip>. When the hero scrolls away, the header takes
 * those same drips along on its bottom edge, without starting them again, and leaves them
 * behind on the hero when you scroll back up. Every later band repaints the header, and fresh
 * paint drips again: new drips, each waiting a few seconds before it runs down.
 * The drips hang straight off the header, and never into the next band: as that band comes
 * up they get shorter, all together, and are gone when it reaches the header.
 *
 *   <art-header label="Sections" data-paint="deep">
 *     <a slot="wordmark" href="#top">Art Van der Vennet</a>
 *     <a href="#about">About</a>
 *     <a href="#work">Work</a>
 *   </art-header>
 *
 * In an app with pages, the links can be routes. Mark the one you are on with
 * aria-current="page" and the header leaves it alone and puts its brushstroke under it.
 * Things to do, as opposed to places to go, sit at the right in the actions slot:
 *
 *   <art-header label="Main" data-paint="deep">
 *     <a slot="wordmark" href="/">OdyFeed</a>
 *     <a href="/about" aria-current="page">About</a>
 *     <art-scheme slot="actions"></art-scheme>
 *     <art-button slot="actions" size="s"><a href="/login">Log in</a></art-button>
 *   </art-header>
 *
 * The wordmark can carry a logo: an <img> (or an inline <svg>) inside the link, before the name.
 * The link's name is the site's name, so the picture gets an empty alt:
 *
 *   <a slot="wordmark" href="/"><img src="/logo.svg" alt="" width="28" height="28">OdyFeed</a>
 *
 * layout.css sizes it to the name and sets it on the name's line. It is repainted with the
 * name, and a title that flies up from the hero lands on the name, beside the logo.
 *
 * Put it first in <body>, before the hero, and end the hero in an <art-drip stagger flush>.
 * The hero and the header are the only things on the page that drip.
 *
 * On a home page the hero's title can be the site's name, and the wordmark at the same time.
 * Mark it with data-wordmark:
 *
 *   <div class="band hero" data-paint="deep" id="top">
 *     <div class="inner"><h1 data-wordmark>Gesso</h1> …</div>
 *   </div>
 *
 * At the top of the page the header then has no wordmark. As you scroll, the title moves up and
 * shrinks until it sits where the wordmark goes, and there the header's own wordmark takes
 * over. Scroll back up and the title comes back down. Pages whose hero holds a page title
 * leave data-wordmark off: their header shows the wordmark all the time. With reduced motion
 * the title scrolls away as usual and the wordmark appears once it is gone under the header.
 *
 * A name that takes more than one line in the hero is marked line by line, not on the <h1>:
 *
 *   <h1><span data-wordmark>Art Van</span> <span data-wordmark>der Vennet</span></h1>
 *
 * Each line flies to its own words in the wordmark, so the lines come together into one on
 * the way up. Keep the same words in the same order as the wordmark. layout.css makes each
 * marked line a block that stays together, so the name breaks between them.
 *
 * On small screens (under 48rem) the links fold away under a "Menu" button. The button says
 * whether the menu is open (aria-expanded) and its three lines turn into a cross. The list is
 * painted down from the bar, and its lines come up one after another as the paint passes
 * them. A link, the button, Escape or a click anywhere outside the header closes it again.
 *
 * The actions stay in the bar on a small screen: that is the place for the one or two things
 * that must be reachable at once. An action that may fold away gets fold. On a wide screen it
 * stands with the other actions, in the order you wrote them; on a small one the header moves
 * it into the menu, as its last line, and pressing it closes the menu:
 *
 *   <art-header label="Main">
 *     <a slot="wordmark" href="/">OdyFeed</a>
 *     <a href="/feed">Feed</a>
 *     <button slot="actions" type="button" aria-label="Notices">…</button>
 *     <art-button slot="actions" fold size="s" variant="secondary"><button type="button">Log out</button></art-button>
 *   </art-header>
 *
 * The header moves it by changing its slot attribute, between "actions" and "folded".
 *
 * A header with so little in it that it fits a phone's bar needs no menu: nofold keeps the
 * links in the bar at every width, and there is no "Menu" button.
 *
 * Attributes
 *   label   accessible name of the navigation landmark (default "Sections")
 *   nofold  never fold the links under a "Menu" button
 *   nodrip  never carry the drips
 *   drips, seed  only used when the first band has no <art-drip> to take along
 *
 * Custom properties
 *   --art-header-height  minimum height of the bar (default 3.5rem)
 *   --art-header-stroke  colour of the brushstroke under the current link (default: the partner pigment)
 *   --art-header-drip    how far the drips hang down when there is no hero drip to copy (default 4rem)
 */
const css = sheet(styles);

// the colours a paint gives to the things in the bar
const ROLES = ['--surface', '--ink', '--ink-muted', '--accent', '--rule', '--focus'];
// what makes a font: the properties ascent() copies onto its ruler
const FONT = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontVariationSettings', 'fontFeatureSettings', 'fontOpticalSizing'];
// a logo in the wordmark: a picture, or a drawing in the page itself
const isLogo = (node) => node.nodeType === Node.ELEMENT_NODE && ['img', 'svg'].includes(node.localName);
const still = matchMedia('(prefers-reduced-motion: reduce)');
// what fly() writes on the hero's title, so it can be taken off again
const FLIGHT = ['translate', 'scale', 'transform-origin', 'opacity', 'position', 'z-index', 'letter-spacing', 'margin-inline-end'];

class ArtHeader extends HTMLElement {
  #raf = 0; #schedule; #under = -1; #reading = -1; #source = null; #coat = null; #drip = null; #tall = 0; #fresh = ''; #resized; #marked; #outside; #compact = null; #title = []; #rest = new Map(); #ascents = new Map();
  constructor() { super(); this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [css]; }

  connectedCallback() {
    if (!this.hasAttribute('data-paint')) this.setAttribute('data-paint', 'deep');
    this.shadowRoot.innerHTML = `
      <div class="paint" aria-hidden="true"></div>
      <div class="bar" part="bar">
        <div class="lead"><slot name="wordmark"></slot></div>
        <nav id="links" part="nav"><div class="fold"><div class="list"><slot></slot><slot name="folded"></slot></div></div></nav>
        <div class="acts" part="actions"><slot name="actions"></slot></div>
        <button class="toggle" type="button" aria-expanded="false" aria-controls="links">
          <span>Menu</span><span class="lines" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>
      </div>
      <div class="wipe" aria-hidden="true"></div>
      <span class="ruler" aria-hidden="true">x<i></i></span>
      <div class="drips" part="drips"></div>`;
    this.shadowRoot.querySelector('nav').setAttribute('aria-label', this.getAttribute('label') || 'Sections');
    // every link in the navigation, and the ones that point at a band of this page
    this.navLinks = [...this.querySelectorAll(':scope > a:not([slot])')];
    this.links = this.navLinks.filter((a) => (a.getAttribute('href') || '').startsWith('#'));
    // the actions that fold into the menu on a small screen (see place())
    this.foldable = [...this.querySelectorAll(':scope > [fold]')];
    // the second coat: a picture of the bar, for the wipe to show in the new colours
    const wordmark = this.querySelector(':scope > [slot="wordmark"]');
    this.shadowRoot.querySelector('.wipe').innerHTML = `<div class="bar">
      <div class="lead">${wordmark ? '<span class="wordmark"></span>' : ''}</div>
      <div class="links"><div class="fold"><div class="list"></div></div></div>
      <div class="acts"></div>
      <span class="toggle"><span>Menu</span><span class="lines"><span></span><span></span><span></span></span></span></div>`;
    // the wordmark's copy: its words, and its logo where it has one, in the order they stand in
    for (const node of wordmark?.childNodes ?? []) {
      if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.TEXT_NODE) continue; // a framework's comment
      this.shadowRoot.querySelector('.wipe .wordmark').append(isLogo(node) ? node.cloneNode(true) : node.textContent);
    }
    // the copy of the list: each link's words. --art-header-nth is a line's place in the menu,
    // for the order the lines come up in when it opens; the folded actions come after the links.
    this.copies = new Map();
    const list = this.shadowRoot.querySelector('.wipe .links .list');
    for (const [nth, item] of [...this.navLinks, ...this.foldable].entries()) {
      item.style.setProperty('--art-header-nth', String(nth));
      if (item.localName !== 'a') continue;
      const copy = document.createElement('span');
      copy.textContent = item.textContent;
      copy.style.setProperty('--art-header-nth', String(nth));
      list.append(copy);
      this.copies.set(item, copy);
    }
    // the menu button (small screens only)
    this.toggle = this.shadowRoot.querySelector('button.toggle');
    this.toggle.addEventListener('click', () => this.open(!this.hasAttribute('data-open')));
    // following a link closes the menu, and so does an action in it
    for (const item of [...this.navLinks, ...this.foldable]) item.addEventListener('click', () => this.open(false));
    // So do two things anywhere on the page. Escape, which hands the focus back to the button
    // when it was in the menu (Safari gives a button no focus on a click, so the key is
    // listened for on the window and not only inside the header). And a click outside the
    // header: on the page, or on a link there.
    this.#outside = (e) => {
      if (!this.hasAttribute('data-open')) return;
      if (e.type === 'keydown') {
        if (e.key !== 'Escape') return;
        const within = this.contains(document.activeElement) || !!this.shadowRoot.activeElement;
        this.open(false);
        if (within) this.toggle.focus();
      } else if (!e.composedPath().includes(this)) this.open(false);
    };
    addEventListener('click', this.#outside);
    addEventListener('keydown', this.#outside);
    // the brushstroke can only be placed once the list has finished opening
    this.shadowRoot.querySelector('nav').addEventListener('transitionend', () => this.update());
    // the brushstroke under the current link, once in each coat
    const W = 300, H = 24, seed = 11;
    const stroke = `<svg class="mark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>${roughFilter('mark', seed, 2.5)}</defs>
      <g class="ink" filter="url(#mark)"><path class="body" d="${strokePath(W, H, seed, { taper: 0.2 })}"/>
        ${bristles(W, H, seed, 3).map((b) => `<path class="streak" d="${b.d}" stroke-width="${b.w}" stroke-linecap="round" fill="none" opacity=".55"/>`).join('')}</g></svg>`;
    for (const bar of this.shadowRoot.querySelectorAll('.bar')) bar.insertAdjacentHTML('beforeend', stroke);
    this.marks = [...this.shadowRoot.querySelectorAll('.mark')];
    this.#under = -1; this.#reading = -1; this.#coat = null; this.#compact = null;
    this.removeAttribute('data-open');
    this.#schedule = () => { cancelAnimationFrame(this.#raf); this.#raf = requestAnimationFrame(() => this.update()); };
    addEventListener('scroll', this.#schedule, { passive: true });
    addEventListener('resize', this.#schedule);
    // the list of links scrolled sideways: the stroke goes with its link
    this.shadowRoot.querySelector('nav .list').addEventListener('scroll', this.#schedule, { passive: true });
    // In an app the page under the header changes without a scroll: a route change swaps the
    // bands and moves aria-current. Watch for both.
    this.#resized = new ResizeObserver(this.#schedule);
    this.#resized.observe(document.body);
    // A framework that takes the page over after the server rendered it (hydration) writes an
    // element's attributes again, its slot among them: an action that had folded into the menu
    // is then put back where it belongs.
    this.#marked = new MutationObserver(() => { this.place(); this.#schedule(); });
    this.#marked.observe(this, { attributes: true, subtree: true, attributeFilter: ['aria-current', 'slot'] });
    this.update();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.#raf);
    removeEventListener('scroll', this.#schedule);
    removeEventListener('resize', this.#schedule);
    removeEventListener('click', this.#outside);
    removeEventListener('keydown', this.#outside);
    this.#resized?.disconnect();
    this.#marked?.disconnect();
    this.fly([]);
  }

  /** Open or close the folded menu (small screens). */
  open(yes) {
    this.toggleAttribute('data-open', yes);
    this.toggle.setAttribute('aria-expanded', String(yes));
    this.update();
  }

  /** True when the links are folded under the menu button. */
  get compact() { return getComputedStyle(this.toggle).display !== 'none'; }

  /**
   * Puts every action that may fold where it belongs at this width: in the menu when the links
   * are folded away, with the other actions when they are not. The actions' box is only there
   * while something is in it.
   */
  place() {
    const slot = this.compact ? 'folded' : 'actions';
    for (const item of this.foldable) if (item.slot !== slot) item.slot = slot;
    const filled = !!this.querySelector(':scope > [slot="actions"]');
    for (const acts of this.shadowRoot.querySelectorAll('.acts')) acts.classList.toggle('filled', filled);
  }

  /**
   * The painted bands of the page, top to bottom: every data-paint element that isn't inside
   * another and takes room on the page. One that isn't drawn is no band: a <noscript> in a
   * paint, say, which a page puts first in <body> to say that JavaScript is off. Counted, it
   * stood at the top of the page as the first band, the hero became the second, and the header
   * hung drips of its own over the hero while the hero still had its own.
   */
  bands() {
    return [...document.querySelectorAll('[data-paint]')]
      .filter((el) => el !== this && !this.contains(el) && !el.parentElement?.closest('[data-paint]') && el.getClientRects().length > 0);
  }

  /**
   * Two questions, two lines across the page.
   * Paint: which band is passing under the header's bottom edge? The header takes the paint of
   * the one before it, so it always stands out against what is directly underneath.
   * Current link: which band is a quarter of the way down the viewport? That is where people
   * read, and where an anchor link lands its section.
   */
  update() {
    // the window crossed the width where the links fold: the actions that fold go with them
    const compact = this.compact;
    if (compact !== this.#compact) { this.#compact = compact; this.place(); }
    const bands = this.bands();
    if (!bands.length) return;
    const tops = bands.map((band) => band.getBoundingClientRect().top);
    const box = this.getBoundingClientRect();
    const open = this.hasAttribute('data-open');
    if (open && !this.compact) { this.open(false); return; } // the window got wide while it was open
    const edge = box.bottom + 1;
    const at = (line) => Math.max(0, tops.findLastIndex((top) => top <= line));
    const under = at(edge), reading = at(edge + innerHeight * 0.25);
    const wipe = this.shadowRoot.querySelector('.wipe');
    this.fly([...bands[0].querySelectorAll('[data-wordmark]')], box, open);

    if (reading !== this.#reading) {
      this.#reading = reading;
      const here = bands[reading].id ? `#${bands[reading].id}` : null;
      for (const a of this.links) {
        if (decodeURIComponent(a.hash) === here) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      }
      // A list too long for the bar scrolls sideways (a phone on its side, a small tablet):
      // bring the new current link into it, to the middle, before the stroke is laid under it.
      const now = this.navLinks.find((a) => a.hasAttribute('aria-current'));
      if (now && !compact) {
        const list = this.shadowRoot.querySelector('nav .list');
        const room = list.getBoundingClientRect(), link = now.getBoundingClientRect();
        if (link.left < room.left || link.right > room.right) list.scrollLeft += link.left - room.left - (room.width - link.width) / 2;
      }
      // paint the stroke afresh under the new link
      for (const mark of this.marks) mark.removeAttribute('data-painted');
      requestAnimationFrame(() => { for (const mark of this.marks) mark.setAttribute('data-painted', ''); });
    }
    // keep the stroke under the current link (its place changes with the window and the weight)
    // the current link is the band you are in, or the page you are on (aria-current="page")
    const current = this.navLinks.find((a) => a.hasAttribute('aria-current'));
    for (const a of this.navLinks) this.copies.get(a)?.classList.toggle('current', a === current);
    wipe.querySelector('.acts').style.setProperty('--acts-width', `${this.shadowRoot.querySelector('.bar[part] > .acts').offsetWidth}px`);
    const bar = this.shadowRoot.querySelector('.bar[part]').getBoundingClientRect();
    // folded away, there is no link to put it under
    // nor when its link is scrolled out of a list that is too long for the bar
    const room = this.shadowRoot.querySelector('nav .list').getBoundingClientRect(), spot = current?.getBoundingClientRect();
    const shown = !!current && (this.compact ? open : spot.left >= room.left - 1 && spot.right <= room.right + 1);
    for (const mark of this.marks) {
      mark.toggleAttribute('data-on', shown);
      if (!shown) continue;
      const link = current.getBoundingClientRect();
      mark.style.setProperty('--mark-x', `${(link.left - bar.left - 3).toFixed(1)}px`);
      mark.style.setProperty('--mark-w', `${(link.width + 6).toFixed(1)}px`);
      mark.style.setProperty('--mark-y', `${(link.bottom - bar.top - 11).toFixed(1)}px`);
    }

    // The repaint follows the scroll. It starts when the boundary of the band under the
    // header's edge reaches that edge, and is done two header heights of scrolling later.
    // Until then the header blends from its old paint (the band two back) at the top into its
    // new one (the band just above the edge) at the bottom, and the blend, one header height
    // tall, travels up through it. Scrolling back up runs the same thing the other way.
    const fresh = bands[Math.max(0, under - 1)], old = bands[Math.max(0, under - 2)];
    const done = under === 0 ? 1 : Math.min(1, Math.max(0, (box.bottom - tops[under]) / (box.height * 2)));
    // no half-way paint behind an open menu: it shows whichever paint the blend is nearer to
    const blending = done < 1 && fresh.dataset.paint !== old.dataset.paint;
    const repainting = blending && !open;
    const paint = (repainting || (blending && done < 0.5) ? old : fresh).dataset.paint || 'deep';
    if (this.getAttribute('data-paint') !== paint) this.setAttribute('data-paint', paint);

    // a new band under the edge: sort out which drips hang there before colouring them
    if (under !== this.#under) {
      const from = this.#under;
      this.#under = under;
      this.drip(under, from, repainting);
    }

    const stale = repainting ? getComputedStyle(old).getPropertyValue('--surface') : '';
    if (repainting) {
      const from = 1 - 2 * done, to = 2 - 2 * done;
      if (this.#coat !== fresh) {
        this.#coat = fresh;
        const style = getComputedStyle(fresh);
        for (const role of ROLES) wipe.style.setProperty(role, style.getPropertyValue(role));
        this.shadowRoot.querySelector('.paint').style.setProperty('--fresh', style.getPropertyValue('--surface'));
        this.#fresh = style.getPropertyValue('--surface');
      }
      // The header's own background lies under the blend, where nobody sees it. A phone's browser
      // reads it all the same: Safari paints the strip above the page, behind the clock, in it.
      // Left on the old paint until the repaint was done, that strip stayed dark over a header
      // that had turned light, and then jumped. So it follows the blend's top edge.
      this.style.setProperty('background-color', `color-mix(in oklch, ${this.#fresh} ${(Math.min(1, Math.max(0, done * 2 - 1)) * 100).toFixed(1)}%, ${stale})`);
      for (const part of this.shadowRoot.querySelectorAll('.paint, .bar, .wipe, .lead, nav, .toggle')) {
        part.style.setProperty('--from', from.toFixed(3));
        part.style.setProperty('--to', to.toFixed(3));
      }
      // the actions take the new paint's inks once the blend has passed the middle of the bar
      const acts = this.shadowRoot.querySelector('.bar[part] > .acts');
      for (const role of ROLES) {
        if (done >= 0.5) acts.style.setProperty(role, wipe.style.getPropertyValue(role)); else acts.style.removeProperty(role);
      }
      wipe.querySelector('.list').scrollLeft = this.shadowRoot.querySelector('nav .list').scrollLeft;
      wipe.setAttribute('data-on', '');
      this.setAttribute('data-repainting', '');
    } else if (this.#coat) {
      this.#coat = null;
      wipe.removeAttribute('data-on');
      this.removeAttribute('data-repainting');
      this.style.removeProperty('background-color');
      for (const role of ROLES) this.shadowRoot.querySelector('.bar[part] > .acts').style.removeProperty(role);
    }

    // The drips never hang into the next band. As its top edge comes up towards the header
    // they are cut off at that edge, all together, shorter and shorter, and are gone by the
    // time it arrives. Scrolling back up they come out again the same way.
    // The band of paint above the drips is always cut away, so they hang straight off the header.
    if (this.#drip) {
      // their height as drip() set it. Asking the drips themselves is a layout on every scroll,
      // and Safari answers wrong the first time: 128px for drips that are 72px tall, which cut
      // their wet edge off until the next scroll.
      const height = this.#tall || this.#drip.offsetHeight, band = height * 0.22;
      const room = under + 1 < tops.length ? Math.max(0, tops[under + 1] - box.bottom) : Infinity;
      const cut = height - band - room;
      this.#drip.style.setProperty('--cut-top', `${(band - 2).toFixed(1)}px`);
      this.#drip.style.setProperty('--cut-bottom', cut > 0 ? `${cut.toFixed(1)}px` : '-40%');
      // while the header is being repainted they take the colour the blend has at its bottom edge
      if (repainting) this.#drip.style.setProperty('--surface', `color-mix(in oklch, ${this.#fresh} ${(Math.min(1, done * 2) * 100).toFixed(1)}%, ${stale})`);
      else this.#drip.style.removeProperty('--surface');
    }
  }

  /**
   * The hero's title (data-wordmark) on its way up to become the wordmark. The flight follows
   * the scroll: it starts at the top of the page and ends when the title's own place has gone
   * under the header's bottom edge. On the way the title moves from its own place to the
   * wordmark's and shrinks to the wordmark's size, over the header. Over the last stretch the
   * two swap: first the header's wordmark comes in under the title, then the title fades away
   * over it. One of the two is solid at every moment, so the name never dims. After that the
   * title stays in its place, unseen, so the page keeps its heading for screen readers. With no title to fly, the wordmark is
   * simply there.
   * A title marked line by line flies line by line: each one goes to its own words in the
   * wordmark, so the lines of a long name come together into one on the way up.
   * A big title is set tighter than the small wordmark. On the way up its letters move apart
   * to the wordmark's spacing, so when the two swap, every letter stands where its twin does.
   */
  fly(lines, box, open) {
    if (lines.length !== this.#title.length || lines.some((line, i) => line !== this.#title[i])) {
      for (const line of this.#title) for (const prop of FLIGHT) line.style.removeProperty(prop);
      this.#title = lines;
      this.#rest.clear();
      this.#ascents.clear();
    }
    const wordmark = this.querySelector(':scope > [slot="wordmark"]');
    if (!lines.length || !wordmark) {
      this.removeAttribute('data-wordmark-away');
      this.style.removeProperty('--wordmark-in');
      return;
    }
    // Where each line is when nothing moves it, to a fraction of a pixel. The flight moves a
    // line and shrinks it about its top left corner, so that corner is where it would be
    // without the flight, plus the move. (offsetTop and offsetLeft are whole pixels: half a
    // pixel out is enough to see the title and the wordmark side by side when they swap.)
    const places = lines.map((line) => {
      const box = line.getBoundingClientRect();
      const [x = 0, y = 0] = (line.style.translate || '0').split(' ').map(parseFloat);
      const top = box.top - y + scrollY, left = box.left - x + scrollX;
      return { top, left, bottom: top + line.offsetHeight };
    });
    const length = Math.max(...places.map((place) => place.bottom)) - box.bottom; // how far you scroll before it is under the header
    const done = length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 1;
    // the last stretch: the title goes, the wordmark comes
    const handover = still.matches ? Math.floor(done) : Math.min(1, Math.max(0, (done - 0.85) / 0.15));
    this.toggleAttribute('data-wordmark-away', handover === 0);
    this.style.setProperty('--wordmark-in', Math.min(1, handover * 2).toFixed(3)); // in over the first half of the swap

    if (still.matches || done === 0 || done === 1) {
      for (const { style } of lines) {
        for (const prop of FLIGHT) if (prop !== 'opacity') style.removeProperty(prop);
        if (done === 1) style.setProperty('opacity', '0'); else style.removeProperty('opacity');
      }
      this.#rest.clear();
      this.#ascents.clear();
      return;
    }
    // What each line has when nothing moves it: its letter-spacing, as a part of its type size,
    // and the margin after it. Read once a flight, before the flight changes either.
    for (const line of lines) {
      if (this.#rest.has(line)) continue;
      const own = getComputedStyle(line);
      this.#rest.set(line, {
        spacing: (parseFloat(own.letterSpacing) || 0) / parseFloat(own.fontSize),
        margin: parseFloat(own.marginInlineEnd) || 0,
        letters: [...line.textContent.trim()].length,
      });
    }
    const landings = this.landings(lines, wordmark);
    const mark = getComputedStyle(wordmark);
    const small = parseFloat(mark.fontSize);
    const loose = (parseFloat(mark.letterSpacing) || 0) / small; // the wordmark's letter-spacing, the same way
    // From where it stood at the top of the page to the wordmark, in step with the scroll but
    // slower than the page, so it never overshoots. It is there when the hand-over starts, so
    // the two swap in the same place. The page moved it by the scroll; undo that.
    const flown = Math.min(1, done / 0.85);
    lines.forEach((line, i) => {
      const { top, left } = places[i], to = landings[i], s = line.style;
      const big = parseFloat(getComputedStyle(line).fontSize), size = small / big;
      // The letters move apart to the wordmark's spacing. That makes the line wider; the margin
      // takes the extra width back, so nothing beside the line moves and the title can't wrap.
      const rest = this.#rest.get(line), wider = (loose - rest.spacing) * flown;
      s.setProperty('letter-spacing', `${(rest.spacing + wider).toFixed(4)}em`);
      s.setProperty('margin-inline-end', `${(rest.margin - wider * rest.letters * big).toFixed(2)}px`);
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
  landings(lines, wordmark) {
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
      const baseline = twin.top + this.ascent(word[0].parentElement); // where the wordmark's letters stand
      return {
        left: twin.left - (mine.left - box.left) * size,
        top: baseline - this.ascent(own[0][0].parentElement) * shrink - (mine.top - box.top) * size,
      };
    });
  }

  /**
   * How far the baseline lies under the top of a letter's box, in the font of the given
   * element. A browser rounds this to whole pixels, each in its own way, so for the same
   * typeface it is not the same share of the type size in the big title as in the small
   * wordmark. Putting the tops of the two letters' boxes together leaves the letters
   * themselves up to a pixel apart; putting the baselines together does not.
   * Measured on a ruler in the header's own shadow tree, once per font per flight.
   */
  ascent(el) {
    const own = getComputedStyle(el), key = FONT.map((prop) => own[prop]).join('|');
    if (!this.#ascents.has(key)) {
      const ruler = this.shadowRoot.querySelector('.ruler');
      for (const prop of FONT) ruler.style[prop] = own[prop];
      const letter = document.createRange();
      letter.selectNodeContents(ruler.firstChild);
      this.#ascents.set(key, ruler.lastChild.getBoundingClientRect().bottom - letter.getBoundingClientRect().top);
    }
    return this.#ascents.get(key);
  }

  /**
   * Leaving the hero, the header takes the hero's drips along: the very same drips (same seed,
   * count, height, and at the same point in their run) on its own bottom edge, where the
   * hero's just were. Scroll back up and they are left behind on the hero.
   * Crossing into any other band repaints the header, and fresh paint drips again: new drips
   * in the new colour, each waiting a few seconds before it runs. The old ones are gone by
   * then: update() has shortened them to nothing as the band came up.
   */
  drip(under, from, repainting) {
    const box = this.shadowRoot.querySelector('.drips');
    if (this.hasAttribute('nodrip')) return;
    if (under === 0) {
      // back at the hero: its drips are its own again
      box.replaceChildren();
      this.#drip = null;
      this.#source?.style.removeProperty('visibility');
      return;
    }
    const source = this.#source = this.bands()[0]?.querySelector('art-drip');
    const carried = from === 0 && source; // straight off the hero
    // same paint as before (the last section and the footer, say): the drips just stay
    if (this.#drip && !carried && !repainting && under > from) return;

    const seed = source?.getAttribute('seed') ?? this.getAttribute('seed') ?? 'header';
    // measured before the new drips are made: nothing reads a style between making an element
    // and putting it in the page (see <art-drip>'s connectedCallback for what Safari does then)
    this.#tall = source?.getBoundingClientRect().height ?? 0;
    const drip = document.createElement('art-drip');
    drip.setAttribute('flush', '');
    drip.setAttribute('pigment', '--surface');
    if (carried) {
      // The very same drips: what the hero's <art-drip> says, and nothing where it says nothing,
      // so both fall back on the same seed and the same count. A hero drip without a seed or a
      // count used to get the header's own ("header", 9) here, and other drips hung there.
      for (const name of ['seed', 'count']) if (source.hasAttribute(name)) drip.setAttribute(name, source.getAttribute(name));
    } else {
      drip.setAttribute('seed', `${seed}-${under}`);
      drip.setAttribute('count', source?.getAttribute('count') ?? this.getAttribute('drips') ?? '9');
    }
    if (this.#tall) drip.style.setProperty('--art-drip-height', `${this.#tall}px`);
    if (!carried || source.hasAttribute('stagger')) drip.setAttribute('stagger', '');
    if (carried) drip.style.setProperty('--art-drip-elapsed', `${((performance.now() - (source.startedAt ?? 0)) / 1000).toFixed(2)}s`);
    this.#drip = drip;
    box.replaceChildren(drip);
    // the hero's own drips would otherwise slide up behind the header's and show double
    source?.style.setProperty('visibility', 'hidden');
  }
}

define('art-header', ArtHeader);
export { ArtHeader };
