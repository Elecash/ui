---
"@ui-sdk/core": patch
---

An agent step reports an action that answers `false` and changes nothing the same way for every action. A `set` to the value the component already holds passes with a result that says so, like `Volume (c2) is already 50, so nothing changed.`, in place of a bare `false`. Any other action that answers `false` and changes nothing, including a primitive's own, fails with `changed nothing`, where before only names like `increment` or `next` did. Actions that put a component in a state it's already in, like `open`, `pause` or `selectAll`, still pass. A primitive whose action means "nothing to do, and that's fine" can return text instead of `false`.
