---
"@ui-sdk/core": patch
"@ui-sdk/react": patch
"@ui-sdk/vue": patch
"@ui-sdk/svelte": patch
"@ui-sdk/solid": patch
"@ui-sdk/angular": patch
---

A Token Input's first markup no longer gives each token's hidden label a `style` attribute, so a page rendered in the browser under a strict `style-src` without `style-src-attr 'unsafe-inline'` sees no violation. The label comes with the tokens the editor renders once it binds.
