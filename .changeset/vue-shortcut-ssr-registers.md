---
"@ui-sdk/vue": patch
---

`useShortcut` no longer registers its shortcut during a server render that runs beside a DOM, like in a component test suite. It registers once the component mounts.
