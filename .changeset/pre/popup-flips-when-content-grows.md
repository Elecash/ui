---
"@ui-sdk/core": patch
---

A popup whose height is capped by `--available-height`, like the default styles' `max-height: var(--available-height)`, flips to the other side when its content grows past the room it has, as it would if it opened with that content, instead of staying where it was and scrolling. The same goes for a popup on the left or right capped by `--available-width`.
