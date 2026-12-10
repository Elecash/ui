---
"@ui-sdk/core": patch
---

Render `data-ending-style` with the state that starts an exit, so in React a controlled checkbox or radio indicator, tabs panel, popup (Popover, Dialog, Menu, Select and every other overlay, with its backdrop) or Navigation Menu content and viewport starts its exit transition with the exit's timing even when something reads layout in the same commit.
