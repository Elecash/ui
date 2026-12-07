// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { toastRegion } from "../src/components/toast/toast"
import { toastProgress } from "../src/components/toast/toast-parts"
import { createToaster } from "../src/components/toast/toaster"
import { attrs, bind, present } from "../src/foundation/kernel/part"
import { createOverlays } from "../src/page/overlays/overlays"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver
Element.prototype.getAnimations ??= () => []

let cleanups: (() => void)[] = []
beforeEach(() =>
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] })
)
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
  vi.useRealTimers()
})

function mountRegion() {
  const toaster = createToaster({ overlays: createOverlays() })
  const region = toastRegion({ id: "r", toaster })
  // As the bar's part does before it reads its slot.
  region.use(toastProgress)
  cleanups.push(region.api.internal.connect(), () => region.destroy())
  // A toast with a bar, whose CSS animation and transition follow the clock
  // from the moment the bar binds, as a browser's would.
  const show = (id: string) => {
    const root = document.body.appendChild(document.createElement("li"))
    const bar = root.appendChild(document.createElement("div"))
    const animation = { animationName: "toast-progress", currentTime: 0 }
    const transition = { transitionProperty: "opacity", currentTime: 0 }
    bar.getAnimations = () => [animation, transition] as unknown as Animation[]
    const progress = region.part("progress", { id })
    const unbind = bind(region.part("root", { id }), root)
    cleanups.push(unbind, bind(progress, bar))
    const run = (ms: number) => {
      animation.currentTime += ms
      transition.currentTime += ms
      vi.advanceTimersByTime(ms)
    }
    return {
      root,
      progress,
      animation,
      transition,
      run,
      unbind,
      duration: () => root.style.getPropertyValue("--toast-duration"),
    }
  }
  return { toaster, region, show }
}

test("a toast's progress shows only while a timer runs it out", () => {
  const { toaster, show } = mountRegion()
  const timed = show(toaster("Saved", { duration: 4000 }))
  const kept = show(toaster("Session", { duration: Infinity }))
  expect(present(timed.progress)).toBe(true)
  expect(present(kept.progress)).toBe(false)
  expect(attrs(timed.progress)["aria-hidden"]).toBe("true")
})

test("a toast's progress is paused with its timer", () => {
  const { toaster, region, show } = mountRegion()
  const { progress } = show(toaster("Saved", { duration: 4000 }))
  expect(attrs(progress)["data-paused"]).toBeUndefined()
  region.api.pause("reading")
  expect(attrs(progress)["data-paused"]).toBe("")
  region.api.resume("reading")
  expect(attrs(progress)["data-paused"]).toBeUndefined()
})

test("an update takes the progress back to its start, and leaves a transition alone", () => {
  const { toaster, show } = mountRegion()
  const id = toaster("Saving", { duration: 4000 })
  const { animation, transition, run, duration } = show(id)
  run(1500)
  toaster.update(id, { title: "Saved", duration: 2000 })
  expect(animation.currentTime).toBe(0)
  expect(transition.currentTime).toBe(1500)
  expect(duration()).toBe("2000ms")
})

test("a timeout that onDismiss cancels takes the progress back to its start", () => {
  const { toaster, show } = mountRegion()
  const id = toaster("Uploading", {
    duration: 4000,
    onDismiss: (details) => details.cancel(),
  })
  const { animation, run } = show(id)
  run(4000)
  expect(animation.currentTime).toBe(0)
})

test("a pause leaves the progress where it is", () => {
  const { toaster, region, show } = mountRegion()
  const { animation, run } = show(toaster("Saved", { duration: 4000 }))
  run(1500)
  region.api.pause("reading")
  region.api.resume("reading")
  expect(animation.currentTime).toBe(1500)
})

test("a progress that mounts late starts from the time already gone", () => {
  const { toaster, show } = mountRegion()
  const id = toaster("Saved", { duration: 4000 })
  vi.advanceTimersByTime(1500)
  const { animation, duration } = show(id)
  expect(animation.currentTime).toBe(1500)
  expect(duration()).toBe("4000ms")
})

test("a closing toast's progress stands still", () => {
  const { toaster, show } = mountRegion()
  const id = toaster("Saved", { duration: 4000 })
  const { root, progress } = show(id)
  // An exit animation, so the toast stays while it leaves.
  root.getAnimations = () =>
    [
      {
        pending: true,
        startTime: null,
        finished: new Promise(() => {}),
        effect: { getComputedTiming: () => ({ endTime: 300, localTime: 0 }) },
      },
    ] as unknown as Animation[]
  expect(attrs(progress)["data-paused"]).toBeUndefined()
  toaster.dismiss(id)
  expect(attrs(progress)["data-paused"]).toBe("")
})

test("a progress that binds before its toast, as a child does in React, still starts from the time already gone", () => {
  const { toaster, region } = mountRegion()
  const id = toaster("Saved", { duration: 4000 })
  vi.advanceTimersByTime(1500)
  const root = document.body.appendChild(document.createElement("li"))
  const bar = root.appendChild(document.createElement("div"))
  const animation = { animationName: "toast-progress", currentTime: 0 }
  bar.getAnimations = () => [animation] as unknown as Animation[]
  cleanups.push(bind(region.part("progress", { id }), bar))
  expect(bar.style.getPropertyValue("--toast-duration")).toBe("4000ms")
  expect(animation.currentTime).toBe(1500)
  cleanups.push(bind(region.part("root", { id }), root))
  expect(root.style.getPropertyValue("--toast-duration")).toBe("4000ms")
})
