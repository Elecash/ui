---
"@ui-sdk/core": patch
---

Smaller bundles for pages with a Drawer. The sheet that moves a drawer now loads once a drawer is made, apart from the page's own code, so a page with a Drawer loads about 12 kB less gzip up front. A drawer opened before that code arrives slides in as soon as it has.
