---
"@ui-sdk/angular": patch
---

Two parts on one element no longer show whichever synced last once the page is running. Where both write an attribute, the element shows the value of the part that keeps its slot, as React's `render` does, whatever the order of `imports`. A `uiToolbarButton uiToggle` keeps the toolbar's tab stop, and a `uiAlertDialogClose uiButton` keeps the `button` slot.
