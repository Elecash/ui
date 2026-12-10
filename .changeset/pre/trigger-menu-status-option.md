---
"@ui-sdk/core": patch
---

A Trigger Menu follows a change to its `status` option at once. When `status` goes back to `"idle"` with nothing matching, the menu closes, or shows its empty part, without waiting for the next edit, and the status and empty parts read the new status.
