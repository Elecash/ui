---
"@ui-sdk/core": patch
"@ui-sdk/react": patch
---

A button-like part bound to an element other than a `<button>`, an `<input>` or a custom element, like a link, no longer keeps `type="button"`, in every framework. In React, an element passed to `render`, like `<Button render={<a href="/docs" />}>`, has none from the server on; a `render` function or a component keeps it until the part binds.
