---
"@ui-sdk/core": patch
---

A mouse click in a resizable handle's hit area but beside the handle, like on a 1px line, clicks the handle, as a click on it does. Before, the click was swallowed, so the handle's `onClick` never ran. What's under the press still gets no click, and a drag still clicks nothing.
