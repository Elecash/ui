---
"@ui-sdk/core": patch
---

A form with `method="dialog"` whose `submit` event a handler prevents leaves its dialog or popover open, like a native `<dialog>`. Before, it closed even when React's `onSubmit` or a native listener called `preventDefault()`. A submit a handler only stops still closes it.
