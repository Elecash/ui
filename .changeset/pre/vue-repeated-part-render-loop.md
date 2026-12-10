---
"@ui-sdk/vue": patch
---

A part rendered by two components at once, like a Dialog with two titles, no longer makes them trade it on every render, which hung the page with "Maximum recursive updates exceeded".
