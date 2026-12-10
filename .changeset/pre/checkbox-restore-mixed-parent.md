---
"@ui-sdk/core": patch
---

A parent checkbox no longer unchecks its group when the browser restores a form on Back or a reload. Each checkbox in the group restores its own state, and the parent follows them.
