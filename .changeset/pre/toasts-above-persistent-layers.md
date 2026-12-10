---
"@ui-sdk/core": patch
---

Toasts now stay above other persistent layers, like a floating window an app binds with `bindPersistentLayer` after the toast region. The region goes back on top when such a layer is shown, and after the others when a popup opens.
