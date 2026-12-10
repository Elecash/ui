---
"@ui-sdk/core": patch
---

A modal no longer turns a scroll area, tabs panel or carousel behind it into a Tab stop. A live region inside one keeps it out of the inert page, and once the rest of its content went inert, it took `tabindex="0"`. Content a modal made inert now still counts as focusable, and the element leaves the tab order until the modal closes.
