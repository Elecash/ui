---
"@ui-sdk/vue": patch
---

Components outside a `<KeepAlive>` no longer register activated and deactivated hooks, and parts no longer cache their listeners per part, so each component mounts with less work and memory.
