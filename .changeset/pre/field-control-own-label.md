---
"@ui-sdk/core": patch
"@ui-sdk/react": patch
"@ui-sdk/vue": patch
"@ui-sdk/solid": patch
"@ui-sdk/svelte": patch
"@ui-sdk/angular": patch
"@ui-sdk/web": patch
---

A control inside a `Field` with an `aria-label` of its own is now named by it, from the server's HTML on, instead of by the field's label.

In React, Vue and Solid, `useFieldControl().props()` gives way to the control's own `aria-label` when it isn't blank, and leaves the field's label off it.
