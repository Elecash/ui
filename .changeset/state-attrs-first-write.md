---
"@ui-sdk/core": patch
"@ui-sdk/web": patch
"@ui-sdk/angular": patch
---

In web components and Angular, a part's first render takes off the other half of an open or checked state from server HTML, like `data-checked` on a segmented control item that a value set as the control upgrades unchecks, so an element never shows both `data-checked` and `data-unchecked`, or both `data-open` and `data-closed`. Letting go of the element puts it back.
