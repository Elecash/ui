---
"@ui-sdk/core": patch
---

A tap on an Autocomplete's or a Combobox's item chooses it in browsers that blur the field before the tap's click, like some iOS in-app webviews. The field's focus loss now waits for a touch press in the list to end. A press that turns into a scroll, or never ends, still closes the list once it's over, and mouse presses are unchanged.
