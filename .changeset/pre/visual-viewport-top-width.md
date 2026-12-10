---
"@ui-sdk/core": patch
---

Dialog and Alert Dialog content, a Drawer's viewport, a sheet's viewport and the toast region write `--visual-viewport-width` and `--visual-viewport-top`, as their docs list, beside `--visual-viewport-height` and `--keyboard-inset`. Before, they wrote only those two.
