---
"@ui-sdk/core": patch
---

A page with a popup ships about 10 kB less gzip in its first chunk. The code that shows a popup, places it beside its trigger and freezes the page for a modal one loads with `import()` once a popup is on the page, instead of with the component. A popup opened before it arrived shows once it has.
