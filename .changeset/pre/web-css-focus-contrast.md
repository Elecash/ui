---
"@ui-sdk/core": patch
---

`web.css` focus outlines reach 3:1 against the page in light and dark. A highlighted item in a menu, select, combobox, autocomplete, listbox or command list now gets an outline beside its faint fill when it's reached from the keyboard, while pointer hover keeps the fill alone: menus, trigger menus, commands and listboxes now write `data-modality` like selects and comboboxes do, and `menuPreset`, `selectPreset`, `comboboxPreset` and `triggerMenuPreset` write it on the content of a popup made with `createPopup`. Select All and Create options get the item styles, and the current navigation menu link and a calendar range's middle days get a mark of their own.
