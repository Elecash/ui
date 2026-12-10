---
"@ui-sdk/core": patch
---

A Checkbox or a Switch keeps the `tabindex` you pass when it renders a native button, the way a Button does. It wrote `tabindex="0"` over yours, so a form that orders its fields with `tabindex` reached it out of order, and `tabindex="-1"` couldn't take it out of the tab order. Rendered as an element that takes no focus on its own, like a custom element, it still writes its own.
