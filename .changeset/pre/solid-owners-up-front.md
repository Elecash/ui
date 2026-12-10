---
"@ui-sdk/solid": patch
---

Components no longer report `RUN_WITH_ANCESTOR_OWNER` in development on Solid 2.0.5. The owners a component's parts and their delivered options hang off are now made when the component is set up, instead of the first time a part reads them, and Pagination's list does the same for its items.
