// @vitest-environment jsdom
// A wheel moves a carousel like a finger: it catches a spring, and its scroll
// rests once its events stop, since Safari's `scrollend` comes mid-momentum.
import { afterEach, expect, test, vi } from "vitest"
import { createCarouselMotion } from "../src/components/carousel/carousel-motion"
import { sheetPhysics } from "../src/foundation/motion/physics"

Object.defineProperty(HTMLElement.prototype, "onscrollend", {
  value: null,
  configurable: true,
})

let destroy: (() => void) | undefined
afterEach(() => {
  destroy?.()
  document.body.replaceChildren()
  vi.useRealTimers()
})

function setup(vertical = false) {
  vi.useFakeTimers()
  const viewport = document.createElement("div")
  document.body.append(viewport)
  const rests: number[] = []
  const none = () => {}
  const motion = createCarouselMotion({
    viewport,
    content: () => undefined,
    axis: () => ({ vertical, rtl: false }),
    positions: () => [0, 500, 1000],
    maxScroll: () => 1000,
    viewportSize: () => 500,
    physics: () => sheetPhysics.ios,
    canDrag: () => true,
    dragFree: () => false,
    reducedMotion: () => false,
    setSnapping: none,
    onRelease: none,
    onScrollRest: (position) => rests.push(position),
    onDragChange: none,
    onSettle: none,
    onScroll: none,
  })
  destroy = motion.destroy
  return { viewport, motion, rests }
}

function springHalfway(
  viewport: HTMLElement,
  motion: { moveTo: (index: number) => void }
) {
  motion.moveTo(1)
  vi.advanceTimersByTime(50)
  return viewport.scrollLeft + viewport.scrollTop
}

test("a sideways wheel catches a spring where it is", () => {
  const { viewport, motion } = setup()
  const caught = springHalfway(viewport, motion)
  expect(caught).toBeGreaterThan(0)
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  vi.advanceTimersByTime(50)
  expect(viewport.scrollLeft).toBe(caught)
})

test("a wheel down the page over a sideways carousel leaves its spring running", () => {
  const { viewport, motion } = setup()
  const before = springHalfway(viewport, motion)
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaY: 40 }))
  vi.advanceTimersByTime(50)
  expect(viewport.scrollLeft).toBeGreaterThan(before)
})

test("a Shift+wheel sent as deltaY catches a sideways carousel's spring", () => {
  const { viewport, motion } = setup()
  const caught = springHalfway(viewport, motion)
  viewport.dispatchEvent(
    new WheelEvent("wheel", { deltaY: 40, shiftKey: true })
  )
  vi.advanceTimersByTime(50)
  expect(viewport.scrollLeft).toBe(caught)
})

test("a Shift+wheel sent as deltaY leaves a vertical carousel's spring running", () => {
  const { viewport, motion } = setup(true)
  const before = springHalfway(viewport, motion)
  expect(before).toBeGreaterThan(0)
  viewport.dispatchEvent(
    new WheelEvent("wheel", { deltaY: 40, shiftKey: true })
  )
  vi.advanceTimersByTime(50)
  expect(viewport.scrollTop).toBeGreaterThan(before)
})

test("a scroll that ends while wheel events still come rests once they stop", () => {
  const { viewport, rests } = setup()
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  viewport.scrollLeft = 300
  viewport.dispatchEvent(new Event("scroll"))
  viewport.dispatchEvent(new Event("scrollend"))
  expect(rests).toEqual([])
  vi.advanceTimersByTime(120)
  expect(rests).toEqual([300])
})

test("a wheel's scroll that still moves after the wheel stops rests at its scrollend", () => {
  const { viewport, rests } = setup()
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  vi.advanceTimersByTime(50)
  viewport.scrollLeft = 100
  viewport.dispatchEvent(new Event("scroll"))
  vi.advanceTimersByTime(100)
  expect(rests).toEqual([])
  viewport.scrollLeft = 300
  viewport.dispatchEvent(new Event("scrollend"))
  expect(rests).toEqual([300])
})

test("after a scrollend the wheel held back, it rests once both wheel and scroll stop", () => {
  const { viewport, rests } = setup()
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  viewport.scrollLeft = 100
  viewport.dispatchEvent(new Event("scroll"))
  viewport.dispatchEvent(new Event("scrollend"))
  vi.advanceTimersByTime(100)
  viewport.scrollLeft = 200
  viewport.dispatchEvent(new Event("scroll"))
  vi.advanceTimersByTime(100)
  expect(rests).toEqual([])
  vi.advanceTimersByTime(20)
  expect(rests).toEqual([200])
})

test("a wheel that catches a spring at an edge it can't scroll past rests once it stops", () => {
  const { viewport, motion, rests } = setup()
  const caught = springHalfway(viewport, motion)
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  vi.advanceTimersByTime(120)
  expect(rests).toEqual([caught])
  expect(motion.isHeld()).toBe(false)
})

test("a rest the wheel held back comes once its last event is a rest gap old", () => {
  const { viewport, rests } = setup()
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  vi.advanceTimersByTime(60)
  viewport.scrollLeft = 300
  viewport.dispatchEvent(new Event("scroll"))
  viewport.dispatchEvent(new Event("scrollend"))
  viewport.dispatchEvent(new WheelEvent("wheel", { deltaX: 40 }))
  vi.advanceTimersByTime(119)
  expect(rests).toEqual([])
  vi.advanceTimersByTime(1)
  expect(rests).toEqual([300])
})
