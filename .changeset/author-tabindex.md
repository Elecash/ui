---
"@ui-sdk/core": minor
"@ui-sdk/web": patch
"@ui-sdk/angular": patch
---

A `tabindex` you pass now replaces a part's own, like a checkbox's, a toast's, a standalone menu trigger's or a file's remove button's, except on an item of a roving group, whose `tabindex` the group keeps managing. Items of `createRovingFocus` count as roving without declaring `focus: "roving"`.
