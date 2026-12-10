---
"@ui-sdk/core": patch
---

A canceled open of a shared popup reports the payload it puts back through `onPayloadChange`, so content filled from it shows the right trigger's payload on the next open.
