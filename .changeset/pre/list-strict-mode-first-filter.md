---
"@ui-sdk/core": patch
---

Suggestions without a `label` that match the text already in an autocomplete now show the first time it opens under React's StrictMode, where they could all be hidden before, most often in a sheet.
