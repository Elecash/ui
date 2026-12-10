---
"@ui-sdk/core": patch
---

An item picked up with the keyboard in `createReorder`, `createTransfer` or `createTreeReorder` goes back to its place when focus moves outside it, as Tab already did. A click on another control, or focus moved from code, left it picked up, with the list showing the unfinished order, and no other item could be dragged until it was dropped. An item picked up with `grab()` from your own controls keeps the move however focus moves.
