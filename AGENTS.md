# Gesso

Rules for AI coding tools that work in this repository. `CLAUDE.md` takes them from this file.

## No AI watermarks

Nothing in this repository, or in its pull requests and issues, says that an AI tool made it.

- A commit message gets no `Co-Authored-By: Claude …` trailer, and no other line that names an AI tool.
- A pull request description, an issue or a comment gets no "Generated with Claude Code" line, and no other note of that kind.
- Code, comments and docs get no such note either.

Claude Code adds the first two by default: leave them off.

## Separate concerns

A file holds one kind of thing: markup in HTML, styles in CSS, behaviour in JavaScript.

- A script holds no CSS. A component is two files in `src/`, its script and its stylesheet, and the script imports the stylesheet as text: `import styles from './art-tape.css' with { type: 'text' };`.
- A script sets no CSS property on what its own stylesheet styles. What it works out (where a drip hangs, how far a lane is filled) it hands over as a custom property, and a rule in the stylesheet uses it. It writes a property only on what the stylesheet can't reach: an element of the page, the host where a rule of the page would win, or a probe it measures with.
- `components/` is built from `src/` by `npm run components` and committed. Never edit it: change `src/`, build, and commit both. `npm run check` fails when the two differ.
- A page holds no `<style>` and no script of its own: the docs page's are `css/docs.css` and `js/docs.js`. A `style` attribute only passes a value to the stylesheet, as a custom property. The one script that stays in the page is the line in `<head>` that sets the theme and the scheme before the stylesheets apply.
- A script still builds its own markup, the SVG it draws included: there is no file to put a computed drawing in.
