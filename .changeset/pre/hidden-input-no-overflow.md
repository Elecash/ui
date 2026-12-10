---
"@ui-sdk/core": patch
---

The hidden form input of a Select, Combobox, Listbox, Checkbox, Checkbox group, Radio group, Switch, File input or Token input, Token input's hidden token labels and `web.css`'s `[data-slot="visually-hidden"]` rule sit at the start of their containing block, in either direction or writing mode, so they no longer lengthen a scroller around an unpositioned scroll area they're in. An invalid input goes back next to its control until its value changes, so the browser's validation message still points at it.
