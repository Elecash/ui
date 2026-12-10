---
"@ui-sdk/react": patch
---

A content part inside a component of your own that mounts in the same update that opens its root, like a `SelectContent` shown once a canceled first open completes, is the only content in the page. Before, the root rendered its own content beside it for one commit, and Escape then threw and left the list open.
