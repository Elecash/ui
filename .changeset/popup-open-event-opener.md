---
"@ui-sdk/core": patch
---

A popup opened from code with the event that caused it, like `open({ event })` from a menu item's tap, opens the way that event would. A touch open focuses the content itself, so no on-screen keyboard appears, as a tap on its trigger does. Without an event, an open from code works as before.
