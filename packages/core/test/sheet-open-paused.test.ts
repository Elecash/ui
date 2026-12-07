// @vitest-environment jsdom
// WebKit keeps drawing an animation from the first start time it's given, so
// an open waiting for its first frame is paused, never timed ahead.
import { afterEach, describe, expect, test, vi } from "vitest"
import { sheetPhysics } from "../src/foundation/motion/physics"
import type {
  SheetDriver,
  SheetDriverOptions,
} from "../src/foundation/popups/sheet-driver"
import { createSheetEffects } from "../src/foundation/popups/sheet-effects"
import { createPointerDriver } from "../src/foundation/popups/sheet-pointer"
import { createScrollSnapDriver } from "../src/foundation/popups/sheet-scroll-snap"

const startTimes: { value: number | null; writtenAt: number }[] = []
let pauses = 0
let fullExtent = 400
Element.prototype.animate = function () {
  let startTime: number | null = null
  return {
    onfinish: null,
    cancel() {},
    pause: () => pauses++,
    get startTime() {
      return startTime
    },
    set startTime(value: number | null) {
      startTimes.push({ value, writtenAt: performance.now() })
      startTime = value
    },
  } as never
}
globalThis.IntersectionObserver = class {
  observe() {}
  disconnect() {}
} as never
const frames: FrameRequestCallback[] = []
window.requestAnimationFrame = (callback) => frames.push(callback)

function runFrame() {
  const time = performance.now()
  for (const callback of frames.splice(0)) {
    callback(time)
  }
  return time
}

let driver: SheetDriver | undefined
afterEach(() => {
  driver?.destroy()
  document.body.replaceChildren()
  startTimes.length = 0
  frames.length = 0
  pauses = 0
  fullExtent = 400
  vi.unstubAllGlobals()
})

function open(create: (options: SheetDriverOptions) => SheetDriver) {
  const host = document.createElement("div")
  const sheet = host.appendChild(document.createElement("div"))
  document.body.append(host)
  const none = () => {}
  driver = create({
    sheet,
    host,
    side: () => "bottom",
    config: () => ({
      snapPoints: [{ id: "full", extent: fullExtent }],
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
    onRest: none,
    onDismiss: none,
    onDismissAttempt: none,
    onDragChange: none,
    isInteractive: () => false,
    onFrame: none,
    onMotion: none,
    onMotionStart: none,
  })
  driver.open("full", true)
}

describe.each([
  ["pointer", createPointerDriver],
  ["scroll-snap", createScrollSnapDriver],
])("an animated open with the %s driver", (_name, create) => {
  test("waits paused at its start, with no start time ahead", () => {
    open(create)
    expect(pauses).toBe(1)
    expect(startTimes).toEqual([])
  })

  test("starts at the time of the sheet's first drawn frame", () => {
    open(create)
    runFrame()
    const frameTime = runFrame()
    expect(startTimes.map(({ value }) => value)).toEqual([frameTime])
    expect(
      startTimes.every(
        ({ value, writtenAt }) => value !== null && value <= writtenAt
      )
    ).toBe(true)
  })
})

test("a relayout of a scroll-snap sheet while its open waits is started by the first frame", () => {
  open(createScrollSnapDriver)
  fullExtent = 300
  driver!.relayout(false)
  expect(startTimes).toEqual([])
  runFrame()
  const frameTime = runFrame()
  expect(startTimes.map(({ value }) => value)).toEqual([frameTime])
})

test("the sheet's effects hold an open paused and start it with the sheet's first frame", () => {
  vi.stubGlobal("CSS", { supports: () => true })
  const sheet = document.body.appendChild(document.createElement("div"))
  const backdrop = document.body.appendChild(document.createElement("div"))
  const effects = createSheetEffects({
    sheet,
    backdrop: () => backdrop,
    outlets: () => [],
    ancestors: () => [],
  })
  effects.play({
    type: "settle",
    extentAt: (elapsed) => Math.min(1, elapsed / 300),
    startTime: performance.now() + 1000,
    duration: 300,
  })
  expect(pauses).toBeGreaterThan(0)
  expect(startTimes).toEqual([])
  effects.sync(performance.now())
  expect(startTimes.length).toBe(pauses)
})
