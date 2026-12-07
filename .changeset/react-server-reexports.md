---
"@ui-sdk/react": patch
---

Ship `@ui-sdk/react/agent`, `observe`, `history`, `color`, `date`, `number`, `gesture`, `image` and `text-match` without `"use client"`, so a route handler or Server Component gets `agentTools` and the other values from core instead of client references. A Server Component that passed one of their functions, like `formatDate`, to a Client Component as a prop now gets React's "Functions cannot be passed directly to Client Components" error: import the function in the Client Component instead.
