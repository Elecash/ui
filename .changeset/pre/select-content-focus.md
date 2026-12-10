---
"@ui-sdk/core": minor
"@ui-sdk/react": minor
"@ui-sdk/vue": minor
"@ui-sdk/svelte": minor
"@ui-sdk/solid": minor
"@ui-sdk/web": minor
"@ui-sdk/angular": minor
---

Add `initialFocus` and `finalFocus` to Select's content, with the same values as on Popover. `initialFocus` wins over Select's own choice of the selected item or the search field, and over a tap focusing the list, so a searchable select can focus its search field on touch. `finalFocus` chooses where focus goes when the list closes. Left unset, focus works as before.
