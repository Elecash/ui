---
"@ui-sdk/vue": patch
---

A root given `items` no longer renders its own content beside one placed inside a component of the app's own, like a styled `SelectContent`, on the first render and in server HTML. The placed part now tells its root as it sets up, not once it has mounted, so this holds for a content whose setup is synchronous. A content `KeepAlive` puts away no longer counts as placed either. This covers Select, Combobox, Autocomplete, Menu, Command and TriggerMenu.
