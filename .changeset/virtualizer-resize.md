---
"@ui-sdk/core": patch
---

`createVirtualizer` records a row's new size in the animation frame after its `ResizeObserver` reports it, instead of inside the observer's callback, which is what WebKit reported as a ResizeObserver loop for a measured list that filters, opens or closes.
