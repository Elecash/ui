---
"@ui-sdk/core": patch
"@ui-sdk/react": patch
---

In React, a controlled value that the page shows without rendering again, like a Command's highlighted `value`, no longer renders every part of the component when it changes. A Command with `value` and `onValueChange` ran every item's render function on each arrow key, where one with `defaultValue` ran none. Parts whose render functions read the value still render with it, as they do when it isn't controlled.
