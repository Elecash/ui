---
"@ui-sdk/core": patch
---

The shared live regions that `announce` and toasts write to empty again seven seconds after a message, so a screen reader moving through the page no longer reads an old message, or a toast that has closed, as page content.
