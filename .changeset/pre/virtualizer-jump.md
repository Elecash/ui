---
"@ui-sdk/core": patch
---

After a jump, like a dragged scrollbar, `scrollTo` or a restored scroll position, `createVirtualizer` leaves the scroller where the jump put it as the rows there are measured for the first time. Before, every row above the fold that measured taller than its estimate pushed `scrollTop` further down.
