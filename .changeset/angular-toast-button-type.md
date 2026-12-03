---
"@ui-sdk/angular": patch
---

`uiToastAction` and `uiToastClose` on a `<button>` with no `type` get `type="button"`, as in the other adapters, so pressing them no longer submits a form around the toast region.
