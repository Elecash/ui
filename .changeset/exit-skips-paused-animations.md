---
"@ui-sdk/core": patch
---

A closing toast, popup or any part that animates out no longer waits for a paused animation inside it, like a countdown bar paused while the pointer is on a toast. It leaves once its own exit finishes, or right away when it has none.
