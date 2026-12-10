---
"@ui-sdk/core": patch
---

With `maxDepth`, `createTreeReorder` no longer moves a block where it would take the row below as its child. Up and Down step past those places, and `move()` returns false.
