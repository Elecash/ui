// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest"
import { sheetPhysics } from "../src/foundation/motion/physics"
import type {
  SheetDriver,
  SheetDriverOptions,
} from "../src/foundation/popups/sheet-driver"
import { createPointerDriver } from "../src/foundation/popups/sheet-pointer"
import { createScrollSnapDriver } from "../src/foundation/popups/sheet-scroll-snap"

const played: {
  keyframes: Keyframe[] | PropertyIndexedKeyframes | null
  options: KeyframeAnimationOptions
  animation: { onfinish: (() => void) | null; isCancelled: boolean }
}[] = []
Element.prototype.animate = function (keyframes, options) {
  const animation = {
    onfinish: null,
    startTime: 0,
    isCancelled: false,
    cancel() {
      animation.isCancelled = true
    },
    pause() {},
  }
  played.push({
    keyframes,
    options: options as KeyframeAnimationOptions,
    animation,
  })
  return animation as unknown as Animation
}
globalThis.IntersectionObserver = class {
  observe() {}
  disconnect() {}
} as unknown as typeof IntersectionObserver
window.requestAnimationFrame = () => 0

let driver: SheetDriver | undefined
afterEach(() => {
  driver?.destroy()
  document.body.replaceChildren()
  played.length = 0
})

function setup(create: (options: SheetDriverOptions) => SheetDriver) {
  const host = document.createElement("div")
  const sheet = host.appendChild(document.createElement("div"))
  document.body.append(host)
  Object.defineProperty(host, "scrollTop", { value: 0, writable: true })
  const rests: (string | null)[] = []
  const none = () => {}
  driver = create({
    sheet,
    host,
    side: () => "bottom",
    config: () => ({
      snapPoints: [
        { id: "half", extent: 200 },
        { id: "full", extent: 400 },
      ],
      dimension: 1000,
      dismissible: true,
      expandOnScroll: true,
      physics: sheetPhysics.ios,
    }),
    size: () => 400,
    closedExtent: () => -120,
    reducedMotion: () => true,
    owns: () => true,
    canMouseDrag: () => true,
    onSnap: none,
    onRest: (id) => rests.push(id),
    onDismiss: none,
    onDismissAttempt: none,
    onDragChange: none,
    isInteractive: () => false,
    onFrame: none,
    onMotion: none,
    onMotionStart: none,
  })
  return { driver, sheet, rests }
}

describe.each([
  ["pointer", createPointerDriver],
  ["scroll-snap", createScrollSnapDriver],
])("with reduced motion, the %s driver", (_name, create) => {
  test("fades the sheet in instead of sliding it up", () => {
    const { driver } = setup(create)
    driver.open("full", true)
    expect(played.map(({ keyframes }) => keyframes)).toEqual([
      { opacity: [0, 1] },
    ])
  })

  test("fades the sheet out where it rests instead of sliding it down", () => {
    const { driver, sheet } = setup(create)
    driver.open("full", false)
    const translate = sheet.style.translate
    driver.close()
    expect(played.map(({ keyframes }) => keyframes)).toEqual([
      { opacity: [1, 0] },
    ])
    expect(sheet.style.translate).toBe(translate)
  })

  test("reports the sheet closed once its fade ends", () => {
    const { driver, rests } = setup(create)
    driver.open("full", false)
    driver.close()
    expect(rests).toEqual(["full"])
    played[0].animation.onfinish?.()
    expect(rests).toEqual(["full", null])
  })

  test("moves between snap points in a short settle without a spring", () => {
    const { driver } = setup(create)
    driver.open("half", false)
    driver.snapTo("full", "imperative")
    expect(played).toHaveLength(1)
    expect(played[0].keyframes).toHaveProperty("translate")
    expect(played[0].options.duration).toBe(200)
  })
})

test("a pointer sheet stays off the screen once its close fade ends", () => {
  const { driver, sheet } = setup(createPointerDriver)
  driver.open("full", false)
  driver.close()
  played[0].animation.onfinish?.()
  expect(sheet.style.translate).toBe("0 520px")
})

test("a scroll-snap sheet holds its close fade until it opens again", () => {
  const { driver } = setup(createScrollSnapDriver)
  driver.open("full", false)
  driver.close()
  const fade = played[0].animation
  fade.onfinish?.()
  expect(fade.isCancelled).toBe(false)
  driver.open("full", false)
  expect(fade.isCancelled).toBe(true)
})
