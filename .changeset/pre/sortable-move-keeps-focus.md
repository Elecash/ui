---
"@ui-sdk/core": patch
---

`move()` on `createReorder`, `createTransfer` and `createTreeReorder`, called from a control inside the item like a Move up button, keeps focus on that control when the framework moves the item's element, as a keyboard drop does.
