---
"@ui-sdk/core": patch
---

A tap on a drawer while it's still opening no longer closes it with the `swipe` reason. A tap that catches the moving drawer lets it go on to where it was heading, and under reduced motion, where the drawer fades in place, a tap on a button in it clicks the button.
