---
"@ui-sdk/core": patch
---

Enter and Space on a menu item, checkbox item or radio item now click it, as a pointer does, so the item's own click handler runs for keys too and calling `event.preventDefault()` in it skips the item's action.
