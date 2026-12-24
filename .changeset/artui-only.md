---
"@vandervennet/gesso": major
---

Gesso has no custom elements of its own any more. The controls are [artui](https://github.com/artvandervennet/artui)'s, and Gesso makes them look like Gesso.

- `@vandervennet/gesso/artui.css` skins all 32 of artui's components. Import it after Gesso's styles and after artui's, without `layer()`. It sets artui's tokens from Gesso's roles on `body` and on every `[data-paint]`, so a component follows the theme, the scheme and the band it is in, and it wins over artui's rules by specificity, so the order the two are bundled in doesn't matter.
- `@vandervennet/gesso/decor.css` is new and has the paint as classes: `.stroke`, `.tape`, `.drip`, `.splatter` and `.signature`.
- `paintHeader(header)` paints a sticky `<header class="header">` around an `<artui-nav>` as the page scrolls: the repaint, the drips and the title that flies into the wordmark. `paintGitflow(el)` draws the git graph of a `.gitflow` list. Each returns a function that stops it.
- Every `<art-*>` element is removed, and `import '@vandervennet/gesso'` no longer defines any element. The README's "Moving from 1.x" lists what each became: `<art-button>` is `<artui-button>` or `<a class="button">`, `<art-header>` is the `.header` markup with `paintHeader`, `<art-scheme>`, `<art-password>` and `<art-share>` are artui's elements of the same name, `<art-canvas>` is `<artui-card>` or `.card`, the decoration elements are classes, and `<art-gitflow>` is `paintGitflow`.
- `--art-header-height`, `--art-drip-height` and `--art-splatter-size` are now `--header-height`, `--drip-height` and `--splatter-size`.
- `<art-swatch>`, `<art-theme>` and `<art-railnav>` are gone without a replacement: only the docs page used them.
