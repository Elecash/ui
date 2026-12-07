// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { toastRegion } from "../src/components/toast/toast"
import { createToaster } from "../src/components/toast/toaster"
import { bind } from "../src/foundation/kernel/part"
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

function mountRegion(maxVisible = 3) {
  const toaster = createToaster({ overlays: createOverlays() })
  const region = toastRegion({ id: "r", toaster, maxVisible })
  cleanups.push(region.api.internal.connect(), () => region.destroy())
  const show = (id: string) => {
    const el = document.body.appendChild(document.createElement("li"))
    const unbind = bind(region.part("root", { id }), el)
    cleanups.push(unbind)
    return {
      duration: () => el.style.getPropertyValue("--toast-duration"),
      unbind,
    }
  }
  return { toaster, show }
}

test("a toast carries its duration, and one that stays carries none", () => {
  const { toaster, show } = mountRegion()
  const timed = show(toaster("Saved", { duration: 4000 }))
  const kept = show(toaster("Session", { duration: Infinity }))
  expect(timed.duration()).toBe("4000ms")
  expect(kept.duration()).toBe("")
})

test("an update gives the toast its new duration, and one that then stays loses it", () => {
  const { toaster, show } = mountRegion()
  const id = toaster("Saving", { duration: 4000 })
  const { duration } = show(id)
  vi.advanceTimersByTime(1000)
  toaster.update(id, { title: "Saved", duration: 2000 })
  expect(duration()).toBe("2000ms")
  toaster.update(id, { duration: Infinity })
  expect(duration()).toBe("")
})

test("a toast back in view carries its whole duration, not the time it has left", () => {
  const { toaster, show } = mountRegion(1)
  const first = toaster("First", { duration: 4000 })
  const shown = show(first)
  vi.advanceTimersByTime(1500)
  const second = toaster("Second", { duration: Infinity })
  shown.unbind()
  vi.advanceTimersByTime(10_000)
  toaster.dismiss(second)
  expect(show(first).duration()).toBe("4000ms")
})
