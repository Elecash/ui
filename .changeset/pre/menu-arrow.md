---
"@ui-sdk/core": minor
"@ui-sdk/react": minor
"@ui-sdk/vue": minor
"@ui-sdk/svelte": minor
"@ui-sdk/solid": minor
"@ui-sdk/web": minor
"@ui-sdk/angular": minor
---

Menu has an Arrow part, `MenuArrow`, like Popover, Select and Tooltip. Put it inside the content and it points at the trigger from the side the menu landed on, with `data-side`, `data-align` and `data-arrow-clamped`. `arrowPadding` on the content, which had no arrow to act on, now keeps it away from the corners. It isn't rendered while the menu shows as a sheet. A menu without the part ships none of its code.
