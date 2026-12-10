---
"@ui-sdk/core": patch
---

ColorPicker's `onValueCommit` runs once for a held arrow key on the area or a slider, when the key comes up or focus leaves the thumb, as Slider's does, where before it ran on every keydown, repeats included.
