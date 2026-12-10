---
"@ui-sdk/core": patch
---

End a drag as canceled when the window loses focus, like an alt-tab mid-drag, so a slider, splitter, scrollbar thumb, sorted item or Image Cropper pan no longer keeps following the pointer after a release the page never heard. It ends the way the browser taking the pointer does, so a Scroll Area or Resizable keeps where the drag left it.
