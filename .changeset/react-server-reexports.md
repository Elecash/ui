---
"@ui-sdk/react": patch
---

Ship `@ui-sdk/react/agent`, `observe`, `history`, `color`, `date`, `number`, `gesture`, `image` and `text-match` without `"use client"`, so a route handler or Server Component gets `agentTools` and the other values from core instead of client references.
