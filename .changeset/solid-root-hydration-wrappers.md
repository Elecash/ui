---
"@ui-sdk/solid": patch
---

A server-rendered Select, Combobox, Listbox, Menu, Dialog or Tooltip hydrates when its root's props, or a Dialog or Tooltip trigger's or a Menu item's, come through a wrapper that spreads `omit(props)` beside a prop of its own. These parts now build the same tree on the server and the client whatever props they're given.
