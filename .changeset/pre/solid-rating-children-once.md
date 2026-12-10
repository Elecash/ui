---
"@ui-sdk/solid": patch
---

A plain child of `RatingItem`, like an icon, is made once per star instead of twice, so a server-rendered rating hydrates without a key miss for each star.
