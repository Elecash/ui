---
"@ui-sdk/core": patch
---

`layer.css` hides the native inputs of checkboxes, radios, switches, selects, sliders, OTP inputs and other form parts before the page hydrates, so a Content Security Policy that drops their inline `style` attribute no longer shows them.
