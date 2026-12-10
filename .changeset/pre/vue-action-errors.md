---
"@ui-sdk/vue": patch
---

Report what an action handler rejects with to `onErrorCaptured` and `app.config.errorHandler`, as Vue does for an event's listener: a Button's `@click`, a Close part's or a toast button's `@action`, a menu item's, a command item's, a trigger menu's or a trigger menu item's `@select`, a menu's, a command's or a tree's `@action`, a combobox's `@create`, and the action props of parts made with `createParts`. A Button, a Close part and a toast button report what theirs throws too. A part with an `error` state still holds the error.
