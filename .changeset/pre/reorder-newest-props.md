---
"@ui-sdk/core": patch
---

`createReorder` now hands `disabled(item)` the props of the item's newest render, as `createRovingFocus` does, so an item enabled after it binds can be picked up.
