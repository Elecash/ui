---
"@ui-sdk/core": minor
"@ui-sdk/react": minor
"@ui-sdk/vue": minor
"@ui-sdk/svelte": minor
"@ui-sdk/solid": minor
"@ui-sdk/web": minor
"@ui-sdk/angular": minor
---

Add `onHighlight` to Trigger Menu and `index` to its items, as Select has, so a long list can be virtualized. `onHighlight` (`@highlight` in Vue, `(highlight)` in Angular, the `highlight` event for web components) reports the highlighted item and its index among the matching items, so the app can bring a row that isn't rendered into view. An item's `index` sets `aria-posinset` and `aria-setsize` from the whole list. A `<ui-trigger-menu-list>` drops the items it rendered from data once the page renders rows of its own, as `<ui-select-list>` does.
