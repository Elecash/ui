---
"@ui-sdk/core": minor
---

`createReorder` and `createTransfer` take a `step` option that runs each change to what the list shows: picking an item up, each move, the drop and putting it back. It receives `commit`, which writes the change, so you can measure the items before and after it and make them glide to their new places. A pointer drop in `createReorder` lets go of `--drag-x` and `--drag-y` inside the same step, so the dropped item can glide from under the pointer. Without `step`, nothing changes.
