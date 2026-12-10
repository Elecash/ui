---
"@ui-sdk/core": patch
---

A closing popup, or any part that animates out, now waits only for the animations its exit starts. A long animation already running inside, like a progress bar, no longer keeps it in the page until that animation ends.
