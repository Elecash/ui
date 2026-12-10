---
"@ui-sdk/angular": patch
---

A field bound with `[(value)]` and a `*uiInputClear` beside it now takes the first key typed into it, and the keyboard can empty it. The field's bound value is checked against what was typed once the change has reached the field, not when the clear button comes or goes.
