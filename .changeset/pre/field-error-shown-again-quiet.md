---
"@ui-sdk/core": patch
---

A field's error that was already showing isn't announced again when React binds the field again, like StrictMode's second mount in development or `<Activity>` and Suspense showing the field again; a new error is still announced.
