---
"@ui-sdk/core": patch
---

An open Dialog, Drawer, Popover, Menu, Trigger Menu, Select, Combobox, Autocomplete, Date Picker, Hover Card or Navigation Menu keeps focus when the focused element inside it leaves the page, or is disabled, hidden or made inert, like a button that removes itself. The popup's content takes focus instead of the page. `keepFocus` now also counts focus on a hidden element, or under an inert shadow host, as lost.
