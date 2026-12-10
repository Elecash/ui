---
"@ui-sdk/core": patch
---

On iPhone and iPad, a modal inside a shadow root scrolls by touch again, and a tap that wobbles on one of its buttons clicks that button. The scroll guard read the shadow host as the touched element, so it stopped every drag in the modal.
