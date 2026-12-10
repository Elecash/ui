---
"@ui-sdk/core": patch
---

A keyboard move to an item that renders later keeps waiting when the render it starts blurs the item focus left and keeps it in the page. In a web Calendar, Page Down from January 31 focuses February 28 again.
