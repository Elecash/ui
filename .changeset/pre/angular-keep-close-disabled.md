---
"@ui-sdk/angular": patch
---

A disabled Close stays disabled while another Close's action runs, and after it fails. A bare `disabled` in the template is taken off the element only for a part that is itself disabled but focusable, not for one that's only blocked by another Close's pending action.
