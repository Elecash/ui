---
"@ui-sdk/core": patch
---

Make a combobox's trigger the Field's control when its input sits in the popup, so the Field's description and invalid state reach the trigger and its label names it, unless the trigger has an `aria-label` of its own. Pressing the label focuses the trigger without opening the popup.
