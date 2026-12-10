---
"@ui-sdk/core": patch
---

A parent checkbox's check-all now drops values no checkbox in the group holds, as uncheck-all already did, so the group's value matches what the form submits. Disabled checkboxes keep their state.
