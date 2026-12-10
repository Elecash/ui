---
"@ui-sdk/core": patch
---

A Date Picker that holds a date people can't pick, before `min`, after `max` or unavailable, marks its input invalid with `aria-invalid` and `data-invalid`, and its form won't submit until the date changes. This covers a default or controlled value, and a selected date that `min`, `max` or `unavailable` moved past. A read-only picker still skips validation, like a read-only input.
