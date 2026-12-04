---
"@ui-sdk/core": minor
---

`createTransfer` takes `group`, the keys that move with the item picked up, so a selection moves between lists together, by drag and with the keyboard, as `group` does in `createReorder`. The group can start in several lists: it gathers into one block where the picked-up item is. The draft adds `keys`, every key moving, and `set`'s details add `moved`, each moved key with the list it came from, while `key`, `from`, `to` and `index` still name the picked-up item. A list takes the group only when `accepts` takes every item that would change lists, else it's skipped. Messages get `count`, and a group reads as "3 items". The dragged copy of a group gets `data-drag-count` and `--drag-count`.
