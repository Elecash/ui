// @vitest-environment jsdom
// Only a finger or a wheel scrolls a scroll-snap sheet closed. A scroll from
// code, like `scrollIntoView({ block: "end" })`, puts it back where it rested.
import { afterEach, expect, test, vi } from "vitest"
import { sheetPhysics } from "../src/foundation/motion/physics"
import type { SheetDriver } from "../src/foundation/popups/sheet-driver"
import { createScrollSnapDriver } from "../src/foundation/popups/sheet-scroll-snap"

const animations: { onfinish: (() => void) | null }[] = []
Element.prototype.animate = function () {
  const animation = { onfinish: null, startTime: 0, cancel() {} }
  animations.push(animation)
  return animation as never
}
let reportVisibility: (entries: Partial<IntersectionObserverEntry>[]) => void
globalThis.IntersectionObserver = class {
  constructor(callback: typeof reportVisibility) {
    reportVisibility = callback
  }
  observe() {}
  disconnect() {}
} as never
Object.assign(window, { ScrollTimeline: class {} })

let driver: SheetDriver | undefined
afterEach(() => {
  driver?.destroy()
  document.body.replaceChildren()
  animations.length = 0
  vi.useRealTimers()
})

function setup() {
  const host = document.createElement("div")
  const sheet = document.createElement("div")
  host.append(sheet)
  document.body.append(host)
  const seen = { dismissed: 0, rests: [] as (string | null)[] }
  const none = () => {}
  driver = createScrollSnapDriver({
    sheet,
    host,
    side: () => "bottom",
    config: () => ({
      snapPoints: [{ id: "full", extent: 400 }],
      dimension: 1000,
      dismissible: true,
      expandOnScroll: true,
      physics: sheetPhysics.ios,
    }),
    size: () => 400,
    closedExtent: () => -120,
    reducedMotion: () => false,
    owns: () => true,
    canMouseDrag: () => true,
    onSnap: none,
    onRest: (id) => seen.rests.push(id),
    onDismiss: () => seen.dismissed++,
    onDismissAttempt: none,
    onDragChange: none,
    isInteractive: () => false,
    onFrame: none,
    onMotion: none,
    onMotionStart: none,
  })
  driver.open("full", false)
  return { host, seen }
}

function scrollClosed(host: HTMLElement) {
  host.scrollTop = 0
  host.dispatchEvent(new Event("scroll"))
  reportVisibility([{ isIntersecting: false }])
  host.dispatchEvent(new Event("scrollend"))
}

test("a scroll from code that hides the sheet doesn't dismiss it", () => {
  const { host, seen } = setup()
  scrollClosed(host)
  expect(seen.dismissed).toBe(0)
})

test("a scroll from code that hides the sheet springs it back where it rested", () => {
  const { host, seen } = setup()
  scrollClosed(host)
  expect(animations).toHaveLength(1)
  animations[0].onfinish?.()
  expect(seen.rests.at(-1)).toBe("full")
  expect(host.scrollTop).toBe(520)
})

test("a swipe that hides the sheet dismisses it", () => {
  const { host, seen } = setup()
  host.dispatchEvent(new Event("touchstart"))
  host.dispatchEvent(new Event("touchmove"))
  scrollClosed(host)
  expect(seen.dismissed).toBe(1)
})

test("a wheel scroll that hides the sheet dismisses it", () => {
  const { host, seen } = setup()
  host.dispatchEvent(new WheelEvent("wheel", { deltaY: 40 }))
  scrollClosed(host)
  expect(seen.dismissed).toBe(1)
})

test("a flick whose finger lifts before its first scroll event dismisses it", () => {
  const { host, seen } = setup()
  host.dispatchEvent(new Event("touchstart"))
  host.dispatchEvent(new Event("touchmove"))
  host.dispatchEvent(new Event("touchend"))
  scrollClosed(host)
  expect(seen.dismissed).toBe(1)
})

test("a wheel that scrolled only a list inside the sheet doesn't make a later scroll from code dismiss it", () => {
  vi.useFakeTimers()
  const { host, seen } = setup()
  host.dispatchEvent(new WheelEvent("wheel", { deltaY: 40 }))
  vi.advanceTimersByTime(200)
  scrollClosed(host)
  expect(seen.dismissed).toBe(0)
})

test("a swipe that scrolled only a list inside the sheet doesn't make a later scroll from code dismiss it", () => {
  vi.useFakeTimers()
  const { host, seen } = setup()
  host.dispatchEvent(new Event("touchstart"))
  host.dispatchEvent(new Event("touchmove"))
  host.dispatchEvent(new Event("touchend"))
  vi.advanceTimersByTime(200)
  scrollClosed(host)
  expect(seen.dismissed).toBe(0)
})

test("a scroll while a finger is down counts as the finger's, with no touchmove", () => {
  const { host, seen } = setup()
  host.dispatchEvent(new Event("touchstart"))
  host.scrollTop = 0
  host.dispatchEvent(new Event("scroll"))
  host.dispatchEvent(new Event("touchend"))
  reportVisibility([{ isIntersecting: false }])
  expect(seen.dismissed).toBe(1)
})

test("a wheel's scroll that ends while the wheel still turns, as in Safari, rests once the wheel stops", () => {
  vi.useFakeTimers()
  const { host, seen } = setup()
  host.dispatchEvent(new WheelEvent("wheel", { deltaY: 40 }))
  host.scrollTop = 1
  host.dispatchEvent(new Event("scroll"))
  host.dispatchEvent(new Event("scrollend"))
  expect(seen.dismissed).toBe(0)
  vi.advanceTimersByTime(120)
  expect(seen.dismissed).toBe(1)
})

test("a sideways wheel isn't a gesture that can scroll the sheet closed", () => {
  const { host, seen } = setup()
  host.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  scrollClosed(host)
  expect(seen.dismissed).toBe(0)
})
