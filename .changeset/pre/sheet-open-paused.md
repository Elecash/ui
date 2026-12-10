---
"@ui-sdk/core": patch
---

An animated sheet rises on an iPhone again instead of showing nothing for a second and appearing at rest: its open now waits paused for its first frame, since WebKit kept drawing from the start time it was first given.
