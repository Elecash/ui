---
"@ui-sdk/core": patch
---

An OTP input hides the browser's selection and autofill colors over its slots in Vue too. The input was set up before it was in the page, so the styles that hide them were never added, and pressing a slot showed the browser's selection highlight over it.
