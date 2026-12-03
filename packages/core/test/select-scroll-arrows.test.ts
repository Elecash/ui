// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { select as bareSelect } from "../src/components/select/select"
import { selectSearch } from "../src/components/select/select-parts"
import { mount } from "../src/testing/mount"

// The list part ships with the search feature.
const select = Object.assign(
  (options: Parameters<typeof bareSelect>[0]) => {
    const instance = bareSelect(options)
    instance.use(selectSearch)
    return instance
  },
  bareSelect,
  { slots: { ...bareSelect.slots, list: {} } }
) as typeof bareSelect

const mounts: { unmount: () => void }[] = []
afterEach(() => {
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

const items = Array.from(
  { length: 20 },
  (_, index) => `<item value="${index}">Item ${index}</item>`
).join("")

function sized(el: HTMLElement) {
  Object.defineProperty(el, "clientHeight", { value: 100 })
  Object.defineProperty(el, "scrollHeight", { value: 400 })
  return el
}

test("the arrows show only toward where the list can scroll, and scroll it while hovered", async () => {
  const view = mount(
    select,
    {},
    `<root><trigger><value /></trigger><content><scroll-up-arrow></scroll-up-arrow><list>${items}</list><scroll-down-arrow></scroll-down-arrow></content></root>`
  )
  mounts.push(view)
  await view.click(view.part("trigger")!)
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) =>
    frames.push(run)
  )
  vi.stubGlobal("cancelAnimationFrame", () => frames.splice(0))
  const up = view.part("scroll-up-arrow")!
  const down = view.part("scroll-down-arrow")!
  const scroller = sized(view.part("list")!)
  scroller.scrollTop = 0
  scroller.dispatchEvent(new Event("scroll"))
  expect(up.getAttribute("aria-hidden")).toBe("true")
  expect([up.hidden, down.hidden]).toEqual([true, false])

  down.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }))
  frames.shift()!(16)
  frames.shift()!(32)
  expect(scroller.scrollTop).toBeGreaterThan(0)
  scroller.dispatchEvent(new Event("scroll"))
  expect([up.hidden, down.hidden]).toEqual([false, false])

  down.dispatchEvent(new PointerEvent("pointerleave"))
  expect(frames).toEqual([])
  scroller.scrollTop = 300
  scroller.dispatchEvent(new Event("scroll"))
  expect([up.hidden, down.hidden]).toEqual([false, true])
})
