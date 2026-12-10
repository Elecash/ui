---
"@ui-sdk/core": patch
---

When the owner's rows change while a row is held, `createTreeReorder` keeps it under the same parent, after the same sibling, wherever the owner moved them. Before, it followed the row after it and could land under another parent.
