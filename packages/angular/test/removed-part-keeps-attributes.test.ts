// @vitest-environment jsdom
import { Component, signal } from "@angular/core"
import { expect, test } from "vitest"
import {
  ImageCropper,
  ImageCropperImage,
  ImageCropperViewport,
} from "../src/image-cropper"
import { Timeline, TimelineItem } from "../src/timeline"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [
    ImageCropper,
    ImageCropperImage,
    ImageCropperViewport,
    Timeline,
    TimelineItem,
  ],
  template: `
    <ol uiTimeline aria-label="Order">
      @for (event of events(); track event) {
        <li uiTimelineItem [value]="event">{{ event }}</li>
      }
    </ol>
    <div uiImageCropper aria-label="Photo" src="photo.png">
      <div uiImageCropperViewport>
        @if (showImage()) {
          <img uiImageCropperImage alt="Photo" />
        }
      </div>
    </div>
  `,
})
class Page {
  readonly events = signal(["paid", "shipped"])
  readonly showImage = signal(true)
}

test("an element Angular takes out keeps what its part wrote", async () => {
  const { host, instance, settle } = await mount(Page)
  const shipped = host.querySelector<HTMLElement>("li:last-child")!
  const img = host.querySelector("img")!
  expect(shipped.dataset.slot).toBe("timeline-item")
  expect(img.dataset.slot).toBe("image-cropper-image")
  expect(img.getAttribute("src")).toBe("photo.png")
  const removed: { slot?: string; src: string | null }[] = []
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.removedNodes) {
        if (node instanceof HTMLElement) {
          removed.push({
            slot: node.dataset.slot,
            src: node.getAttribute("src"),
          })
        }
      }
    }
  })
  observer.observe(host, { childList: true, subtree: true })
  instance.events.set(["paid"])
  instance.showImage.set(false)
  await settle()
  observer.disconnect()
  expect(removed).toEqual([
    { slot: "timeline-item", src: null },
    { slot: "image-cropper-image", src: "photo.png" },
  ])
})
