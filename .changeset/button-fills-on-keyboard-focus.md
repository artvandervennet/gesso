---
"@vandervennet/gesso": patch
---

An `<art-button>` no longer stays filled after a click. It filled whenever the focus was in it, and a click leaves the focus there, as does a dialog that closes and hands the focus back to the button that opened it, so the button looked hovered until the next click somewhere else. It now fills on hover and on keyboard focus (`:focus-visible`), the focus that also shows the outline.
