---
"@ui-sdk/core": patch
---

`agent.snapshot()` reads the page afresh every time, so it no longer throws when components unmount and mount again in the same task, like a test that mounts several pages in a row.
