---
"@ui-sdk/core": patch
---

A scroll picker lands on a value set from code even when the browser drops its smooth scroll there, as WebKit does while a Drawer opens, instead of leaving the old option centered and selecting the ones it passes later.
