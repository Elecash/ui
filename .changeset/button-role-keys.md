---
"@ui-sdk/core": minor
---

Press a part with a `press` and the `button` role, or no role and an element with `role="button"`, on Enter and Space when it renders as something other than a native button, like a `<div>` or an SVG `<g>`.

For triggers rendered that way: Space now presses as the key comes up, like a native button, on Accordion, Collapsible, Navigation Menu, Menu, Popover, Dialog, Alert Dialog and Drawer triggers. Date Picker's trigger takes Enter and Space. Enter on an open Menu trigger closes it. Enter on a popup trigger rendered as a link follows the link. Popover, Dialog, Drawer, Navigation Menu and Date Picker triggers get `role="button"` and a tab stop when they can't take focus. A popup's link trigger stays a link.

If you handled Enter or Space yourself on a non-button part with a `press`, remove it, or call `event.preventDefault()` to keep only yours: otherwise it presses twice.
