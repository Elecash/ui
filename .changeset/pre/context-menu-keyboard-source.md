---
"@ui-sdk/core": patch
---

A context menu opened with Shift+F10 or the context menu key now reports `source: "keyboard"` in its open change, instead of a pointer source. Chromium fires that `contextmenu` as a mouse pointer event with no button pressed.
