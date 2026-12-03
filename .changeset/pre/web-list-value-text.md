---
"@ui-sdk/web": patch
---

Text assigned to a live property that holds a list, like the `value` of a Toggle Group, Accordion or Checkbox Group or a Tree's `expanded`, is read the way its attribute is, as comma-separated values. `el.value = "indoor"` reads back `["indoor"]`, so a framework that sets `value="indoor"` as a property presses the right toggle, and a range calendar takes `"2026-01-06,2026-01-07"`.
