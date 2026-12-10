---
"@ui-sdk/core": patch
---

Opening a menu or a list with many checked items, or checking a parent checkbox, no longer forces a style recalculation per item: parts that start an enter animation together read their transitions once, after the last of them.
