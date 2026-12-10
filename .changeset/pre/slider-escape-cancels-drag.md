---
"@ui-sdk/core": patch
---

Escape during a Slider drag puts the value back where the drag started and commits nothing, and the key goes no further, so a dialog around it stays open.
