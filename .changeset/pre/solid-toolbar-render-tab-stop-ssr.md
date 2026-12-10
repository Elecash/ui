---
"@ui-sdk/solid": patch
---

A Solid toolbar rendered on the server puts its tab stop on its first item when that item renders through `render` or sits inside another component, like a `ToolbarButton` that renders a `SelectTrigger` inside a `Select`. Before, the server's HTML gave the stop to a later item until the page hydrated.
