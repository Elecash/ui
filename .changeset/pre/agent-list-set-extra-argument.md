---
"@ui-sdk/core": patch
---

An agent's `setChecked`, `setValue` or other set of a list refuses one item followed by another argument, like `setChecked("Bloom", false)`, instead of reading it as a list of that one item and dropping the rest.
