---
"@ui-sdk/angular": patch
---

`*uiNumberInputScrubAreaCursor` renders in the document body while a scrub runs, as the docs say and the other adapters do, so a transformed or clipping ancestor can't move or hide it.
