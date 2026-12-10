---
"@ui-sdk/core": patch
---

`createHistory` leaves out the tabs and sections an agent's step opens and closes again while it looks for its component. Only the tab or section the step selects gets an entry, so stepping back no longer walks through tabs the agent only looked behind.
