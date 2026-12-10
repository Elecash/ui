// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { toastRegion } from "../src/components/toast/toast"
import { createToaster } from "../src/components/toast/toaster"
import { restoreFocus } from "../src/foundation/kernel/modality"
import { attrs, bind } from "../src/foundation/kernel/part"
import { createOverlays } from "../src/page/overlays/overlays"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver
Element.prototype.getAnimations ??= () => []

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
})

const settle = () => new Promise((resolve) => setTimeout(resolve))

const mouse = (type: string) =>
  new PointerEvent(type, {
    bubbles: type === "pointerdown",
    pointerType: "mouse",
    pressure: 0.5,
  })

function mountRegion() {
  const toaster = createToaster({ overlays: createOverlays() })
  const region = toastRegion({ id: "r", toaster })
  const el = document.body.appendChild(document.createElement("section"))
  cleanups.push(bind(region.part("region", {}), el), () => region.destroy())
  const show = (title: string) => {
    const id = toaster(title)
    const root = el.appendChild(document.createElement("li"))
    root.tabIndex = 0
    const close = root.appendChild(document.createElement("button"))
    cleanups.push(bind(region.part("root", { id }), root))
    return { id, root, close }
  }
  const expanded = () =>
    attrs(region.part("region", {}))["data-expanded"] === ""
  return { toaster, region, el, show, expanded }
}

test("a toast closing under the pointer keeps the stack expanded and paused until its exit ends", async () => {
  const { toaster, region, el, show, expanded } = mountRegion()
  show("Saved")
  const closing = show("Deleted")
  el.dispatchEvent(mouse("pointerenter"))
  closing.root.dispatchEvent(mouse("pointerenter"))
  expect(expanded()).toBe(true)
  let endExit = () => {}
  const exit = {
    pending: true,
    startTime: null,
    finished: new Promise<void>((resolve) => (endExit = resolve)),
    effect: { getComputedTiming: () => ({ endTime: 300, localTime: 0 }) },
  }
  closing.root.getAnimations = () => [exit] as unknown as Animation[]
  toaster.dismiss(closing.id)
  expect(closing.root.hasAttribute("inert")).toBe(true)
  // The pointer falls through the inert toast, out of the region.
  closing.root.dispatchEvent(mouse("pointerleave"))
  el.dispatchEvent(mouse("pointerleave"))
  expect(expanded()).toBe(true)
  expect(region.get().paused).toBe(true)
  endExit()
  await settle()
  expect(expanded()).toBe(false)
})

test("focus from a pointer press doesn't expand the stack, and keyboard focus does", async () => {
  const { show, expanded } = mountRegion()
  const first = show("Saved")
  const second = show("Deleted")
  await settle()
  first.close.dispatchEvent(mouse("pointerdown"))
  first.close.focus()
  expect(expanded()).toBe(false)
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }))
  second.close.focus()
  expect(expanded()).toBe(true)
})

test("the region's shortcut expands the stack after a pointer press", async () => {
  const { region, show, expanded } = mountRegion()
  const { close } = show("Saved")
  await settle()
  close.dispatchEvent(mouse("pointerdown"))
  expect(region.api.focus()).toBe(true)
  expect(expanded()).toBe(true)
})

test("keyboard focus coming back from a popup expands the stack", async () => {
  const { show, expanded } = mountRegion()
  const { close } = show("Saved")
  const opener = document.body.appendChild(document.createElement("button"))
  await settle()
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
  opener.focus()
  restoreFocus(close)
  expect(expanded()).toBe(true)
})

test("turning pauseOnHover off while the pointer is on the region resumes the timers, and on again pauses them", () => {
  const { toaster, region, el, show } = mountRegion()
  show("Saved")
  el.dispatchEvent(mouse("pointerenter"))
  expect(region.get().paused).toBe(true)
  region.setOptions({ id: "r", toaster, pauseOnHover: false })
  expect(region.get().paused).toBe(false)
  region.setOptions({ id: "r", toaster, pauseOnHover: true })
  expect(region.get().paused).toBe(true)
})

test("turning pauseOnWindowBlur off while the window is away resumes the timers", async () => {
  const { toaster, region, show } = mountRegion()
  show("Saved")
  window.dispatchEvent(new FocusEvent("blur"))
  await settle()
  expect(region.get().paused).toBe(true)
  region.setOptions({ id: "r", toaster, pauseOnWindowBlur: false })
  expect(region.get().paused).toBe(false)
})
