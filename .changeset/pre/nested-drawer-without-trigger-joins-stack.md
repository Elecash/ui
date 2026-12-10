---
"@ui-sdk/core": patch
"@ui-sdk/react": patch
---

A dialog or drawer without a trigger, opened with `open` or a controller from inside another, now joins its stack like one opened from a trigger: it reports `nested` and `data-nested`, the one beneath reports `nestedOpen` and `data-nested-open`, and `--drawer-stack` counts it. In React, that holds for a drawer whose parent renders into a `container` too.
