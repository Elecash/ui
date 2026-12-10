---
"@ui-sdk/core": patch
---

Escape closes an open trigger menu even when its editor prevents the key, like a ProseMirror or Tiptap editor does. The menu takes the key before the editor hears it, and a dialog around the editor stays open.
