---
"@ui-sdk/core": patch
---

`createHistory`'s `seek` and `undoSource` now report the source they're called with, like a person's Undo press wrapped in `withSource`, or `"programmatic"` from code, instead of `"agent"`.
