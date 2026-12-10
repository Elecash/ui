---
"@ui-sdk/core": patch
---

A modal now makes a region with `aria-live="off"` inert with the rest of the page, whatever its role, so a Slider's value goes inert too. A Calendar's heading goes inert as well, like a Carousel's slides.
