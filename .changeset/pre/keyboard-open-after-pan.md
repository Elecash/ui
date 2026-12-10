---
"@ui-sdk/core": patch
---

Set `data-keyboard` on a Drawer, a Dialog and a Toast region whenever the on-screen keyboard is open, also when iOS pans the page to a field focused from code and the keyboard covers none of it, from the same measurement as `bindViewport`, which no longer takes a desktop window made shorter for a keyboard.
