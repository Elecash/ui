---
"@ui-sdk/core": patch
---

A press on a dialog's backdrop that closes a menu, or a modal popover, open inside the dialog closes only that popup, and the dialog stays open. The menu takes that press, as it does any outside press, but the dialog closed on it too. A popup that lets presses through, like a popover that isn't modal, still closes with the dialog.
