---
"@ui-sdk/core": patch
---

Keep a dropped item where it was dropped while a controlled owner saves and passes the new value back later, for up to a second, instead of showing the old order in between, and keep a second drop's order on screen while the first drop's value arrives. To refuse a move at once, call `details.cancel()`.
