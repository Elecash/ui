---
"@ui-sdk/core": patch
---

A controlled Dialog or Drawer whose `open` turns true while its content is attaching no longer overflows the stack. The open that arrives mid-attach is the show already running, so it no longer shows the dialog again on top of itself.
