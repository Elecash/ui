---
"@ui-sdk/core": patch
---

A Menu closed by a press on something that can't take focus, like blank space or plain text, now returns focus to its trigger, as other popups do. A press on something focusable still leaves focus there. In Firefox, a popup that keeps an outside press from reaching the page now returns focus too.
