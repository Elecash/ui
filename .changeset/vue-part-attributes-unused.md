---
"@ui-sdk/vue": patch
---

A page that never calls `providePartAttributes` ships a little less of it, and its parts no longer look up their scope a second time as they mount.
