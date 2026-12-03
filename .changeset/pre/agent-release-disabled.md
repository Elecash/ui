---
"@ui-sdk/core": patch
---

Refuse an agent's `setValue` that releases a disabled toggle or checkbox, or empties a toggle group with `deselectable={false}`, which a person can't do. Inside `data-agent-secret`, an agent's answer no longer depends on what a toggle or checkbox group holds: it can't choose a disabled item, on or not, and `setValue` on a group with a disabled item is refused, so it changes items one at a time.
