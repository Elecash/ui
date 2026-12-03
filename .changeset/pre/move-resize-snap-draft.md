---
"@ui-sdk/core": patch
---

Add `snap` and `onDraftChange` to `createMove` and `createResize`, so a drag can line up with what's near it and something outside can follow it, and `surfacePointerdown` to `createResize`, which draws a new box from a press on empty space.
