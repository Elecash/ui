---
"@ui-sdk/core": patch
"@ui-sdk/vue": patch
---

A nested popup without a trigger, like a popover opened with `open` from a button inside another, now counts as inside the popup around it when either one renders into a `container`, so moving focus into it or pressing inside it keeps its parent open. The `container` docs now say what nested popups do: they render into the same container, unless they set their own.
