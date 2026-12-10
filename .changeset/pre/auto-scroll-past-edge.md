---
"@ui-sdk/core": patch
---

`createAutoScroll` keeps scrolling the scroller a drag was last over while the pointer is past its edge, at full speed. `onScroll` now hears `scrolled`, how far each scroller it moved has gone since the drag began, and a new `inset` option moves a scroller's edge past content that covers it, like a sticky header.
