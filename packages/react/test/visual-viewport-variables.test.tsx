// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
} from "../src/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "../src/dialog"
import { Drawer, DrawerContent, DrawerTitle } from "../src/drawer"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  document.body.replaceChildren()
})

const viewport = Object.assign(new EventTarget(), {
  width: 390,
  height: 844,
  offsetTop: 0,
  offsetLeft: 0,
  scale: 1,
})
Object.defineProperty(window, "visualViewport", { value: viewport })
Object.defineProperty(window, "innerHeight", { value: 844 })

async function move(changes: Partial<typeof viewport>) {
  Object.assign(viewport, changes)
  await React.act(async () => viewport.dispatchEvent(new Event("scroll")))
}

test.each([
  [
    "dialog-content",
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Edit</DialogTitle>
      </DialogContent>
    </Dialog>,
  ],
  [
    "alert-dialog-content",
    <AlertDialog defaultOpen>
      <AlertDialogContent>
        <AlertDialogTitle>Delete</AlertDialogTitle>
      </AlertDialogContent>
    </AlertDialog>,
  ],
  [
    "drawer-viewport",
    <Drawer defaultOpen>
      <DrawerContent>
        <DrawerTitle>Filters</DrawerTitle>
      </DrawerContent>
    </Drawer>,
  ],
])(
  "the %s follows the visual viewport's width and top, panned and pinch-zoomed",
  async (slot, ui) => {
    await move({ width: 390, height: 844, offsetTop: 0, scale: 1 })
    const host = document.body.appendChild(document.createElement("div"))
    root = createRoot(host)
    await React.act(async () => root!.render(ui))
    const el = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!
    const read = () =>
      ["width", "height", "top"].map((name) =>
        el.style.getPropertyValue(`--visual-viewport-${name}`)
      )
    // A drawer's sheet loads with `import()`, so its viewport follows once it's in.
    await vi.waitFor(async () => {
      await move({ offsetTop: 120 })
      expect(read()[2]).toBe("120px")
    })
    const panned = read()
    await move({ width: 195, height: 422, offsetTop: 300, scale: 2 })
    expect([panned, read()]).toEqual([
      ["390px", "844px", "120px"],
      ["195px", "422px", "300px"],
    ])
  }
)
