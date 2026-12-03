---
"@ui-sdk/core": patch
"@ui-sdk/solid": patch
---

In Solid, a toggle or checkbox in a controlled group now settles in the flush where the group's `value` changes, so one whose props read the same signal no longer runs twice for one press.
