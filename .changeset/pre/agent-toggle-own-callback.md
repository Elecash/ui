---
"@ui-sdk/core": patch
---

Run a toggle's own `onPressedChange` before an agent's `setValue` or `toggle` on its group changes it, so `details.cancel()` stops the agent as it stops a person's press.
