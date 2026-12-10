---
"@ui-sdk/core": patch
---

An input whose own props read its InputGroup's state, like a class from `filled`, can be typed in and emptied again. The group heard each keystroke before the input did, and a framework rendering in between, like Vue, wrote the input's old value back.
