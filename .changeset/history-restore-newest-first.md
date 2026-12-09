---
"@ui-sdk/core": patch
---

`createHistory` puts keys back newest first when `seek` goes back and in `undoSource`, so a control inside a tab goes back before the tab does. Before, seeking back over an agent step that opened a tab and changed a control on it closed the tab first, and putting the control back opened the tab again.
