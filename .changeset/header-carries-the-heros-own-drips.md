---
"@vandervennet/gesso": patch
---

`<art-header>` now carries the hero's own drips when the hero's `<art-drip>` has no `seed` or no `count`. It gave its copy a seed and a count of its own ("header", 9) in that case, so other drips hung under the header than under the hero: more of them, in other places. A hero drip with both attributes was already copied right.
