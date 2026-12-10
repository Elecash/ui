---
"@ui-sdk/react": patch
"@ui-sdk/vue": patch
"@ui-sdk/solid": patch
"@ui-sdk/svelte": patch
"@ui-sdk/web": patch
---

A Combobox with `items` renders no list of its own when you place a `ComboboxList` yourself, inside a `ComboboxContent` or not. Before, a list placed outside a `ComboboxContent` got a second list beside it with the same id, and each item twice.
