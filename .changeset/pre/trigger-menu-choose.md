---
"@ui-sdk/core": patch
"@ui-sdk/web": patch
---

A Trigger Menu's `choose(value)` chooses an item of the open menu the way Enter does, so an agent can pick one, and `insert()` focuses a field with no caret first instead of doing nothing. Choosing or pressing an argument's suggestion takes that suggestion, not the highlighted one.
