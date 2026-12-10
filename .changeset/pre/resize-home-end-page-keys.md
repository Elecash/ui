---
"@ui-sdk/core": patch
---

`createResize`'s `keydown` takes Home and End on an edge handle, to the box's smallest and largest size, and Page Up and Page Down, to move the edge by `largeStep`, as a slider does.
