---
"@ui-sdk/core": patch
---

A shortcut can list several keys for one action, like `"mod+shift+z mod+y"`, and `allowInInput: false` now keeps it out of text fields whatever its keys. Leave `allowInInput` out, or pass `"modifier"`, to run only shortcuts with Command, Control or Option there.
