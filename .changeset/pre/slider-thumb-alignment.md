---
"@ui-sdk/core": minor
"@ui-sdk/react": minor
"@ui-sdk/vue": minor
"@ui-sdk/svelte": minor
"@ui-sdk/solid": minor
"@ui-sdk/web": minor
"@ui-sdk/angular": minor
---

Add `thumbAlignment` to Slider. `"edge"` keeps each thumb inside the track: at the minimum its start edge meets the track's start, at the maximum its end edge meets the track's end. It's positioned in CSS with nothing measured, so server markup is right before hydration, and a press still lands the thumb's center under the pointer.
