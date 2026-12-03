---
"@ui-sdk/core": minor
---

Add `@ui-sdk/core/layer.css`. Import it first in the app's global stylesheet: it declares the `ui-sdk` cascade layer before every other layer, so app styles and utilities win over ui-sdk's, and it ships the rules server-rendered markup needs before hydration, like keeping closed content with `hidden` hidden when a class sets `display`.
