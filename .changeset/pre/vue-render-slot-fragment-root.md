---
"@ui-sdk/vue": patch
---

A part binds to a component in its `#render` slot whose own root is a `<slot>`. Vue gives such a component an empty text node as its element, so the part bound to that and threw errors like `el.matches is not a function`. It now binds to the element inside that carries the part's `data-slot`, or the component's first element.
