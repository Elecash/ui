---
"@ui-sdk/core": patch
---

A trackpad or wheel swipe on a Carousel no longer stutters or jumps back in Safari: a wheel catches a running spring as a finger does, and the scroll rests once the wheel stops, not at Safari's early `scrollend`. A scroll picker waits for the wheel the same way before it settles on an option.
