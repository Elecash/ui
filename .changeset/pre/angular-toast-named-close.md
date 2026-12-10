---
"@ui-sdk/angular": patch
---

An empty `uiToastClose` with a name of its own, from `aria-label`, `aria-labelledby` or `title`, stays empty instead of showing the toast's `cancel` label, as in the other adapters.
