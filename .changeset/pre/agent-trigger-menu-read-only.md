---
"@ui-sdk/core": patch
---

Refuse an agent's `setOpen` and `insert` on a trigger menu whose field is read-only or disabled, which a person can't type in. An agent's `setValue` and `clear` on an Input, Textarea or Password Input also leave it alone when its element is read-only through `render` or a ref.
