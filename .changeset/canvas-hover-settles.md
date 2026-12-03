---
"@vandervennet/gesso": patch
---

A linked `<art-canvas>` grows 1% on hover, where it grew 3%, and it answers the pointer at once and settles gently (`--dur-wash`, `--ease-settle`) where it started slowly. When the pointer leaves, the canvas stays in front of its neighbours until its shadow has settled back, so the shadow is no longer cut off by the canvas beside it.
