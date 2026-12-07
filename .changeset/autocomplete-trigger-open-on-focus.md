---
"@ui-sdk/core": patch
---

With `openOnFocus`, an Autocomplete's trigger opens the suggestions on its first press, while the field isn't focused yet. Before, the focus it moved to the field opened them and the same press closed them again.
