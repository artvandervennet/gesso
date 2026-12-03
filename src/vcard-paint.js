// Paints <solid-vcard-card> (Kilian Leroy's Solid vCard element, @kiliankil/solid-vcard-card)
// in Gesso. The element comes with its own black-and-gold look inside its shadow root and has
// no styling hooks, but the shadow root is open, so this stylesheet is adopted into each card.
// Adopted stylesheets come after the card's own <style>, so equal selectors win. Gesso's custom
// properties inherit into the shadow root, so the card follows the theme, the paint and the scheme.
//
//   import { paintVcards } from '@vandervennet/gesso/components/vcard-paint.js';
//   const stop = paintVcards(document.querySelector('.card-wall'));   // now, and whenever one is added
//
// Not part of the component index: import it only where you use the element.

import styles from './vcard-paint.css' with { type: 'text' };

let sheet;

/**
 * Repaint every <solid-vcard-card> inside `container`, now and whenever one is added.
 * Returns a function that stops watching.
 */
export function paintVcards(container = document.body) {
  sheet ??= new CSSStyleSheet();
  if (!sheet.cssRules.length) sheet.replaceSync(styles);
  const paint = () => {
    for (const card of container.querySelectorAll('solid-vcard-card')) {
      if (card.shadowRoot && !card.shadowRoot.adoptedStyleSheets.includes(sheet)) {
        card.shadowRoot.adoptedStyleSheets = [...card.shadowRoot.adoptedStyleSheets, sheet];
      }
    }
  };
  const observer = new MutationObserver(paint);
  customElements.whenDefined('solid-vcard-card').then(() => {
    paint();
    observer.observe(container, { childList: true, subtree: true });
  });
  return () => observer.disconnect();
}
