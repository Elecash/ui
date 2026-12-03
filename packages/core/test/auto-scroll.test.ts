// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createAutoScroll } from "../src/foundation/drag-and-drop/auto-scroll"

let frames: FrameRequestCallback[] = []
vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) =>
  frames.push(run)
)
vi.stubGlobal("cancelAnimationFrame", () => {})

const nextFrame = () => {
  const due = frames
  frames = []
  due.forEach((run) => run(0))
}

afterEach(() => {
  frames = []
  document.body.replaceChildren()
})

// A list 200px tall at 100px from the top of the viewport, holding 700px of rows.
function mountList() {
  const list = document.body.appendChild(document.createElement("div"))
  list.style.overflowY = "auto"
  const row = list.appendChild(document.createElement("div"))
  Object.defineProperties(list, {
    clientHeight: { value: 200 },
    scrollHeight: { value: 700 },
  })
  list.getBoundingClientRect = () => new DOMRect(0, 100, 200, 200)
  list.scrollTop = 300
  document.elementsFromPoint = (x, y) =>
    x >= 0 && x <= 200 && y >= 100 && y <= 300
      ? [row, list, document.body]
      : [document.body]
  return list
}

test("a drag held past the list's edge keeps scrolling it at full speed", () => {
  const list = mountList()
  const scroll = createAutoScroll()
  scroll.update(100, 200)
  nextFrame()
  scroll.update(100, -20)
  nextFrame()
  expect(list.scrollTop).toBe(282)
  nextFrame()
  expect(list.scrollTop).toBe(264)
  scroll.stop()
})

test("a drag past the edge onto another target, or off to the side, leaves the list alone", () => {
  const list = mountList()
  const trash = document.body.appendChild(document.createElement("div"))
  const under = document.elementsFromPoint
  document.elementsFromPoint = (x, y) =>
    y >= 40 && y < 100 ? [trash, document.body] : under(x, y)
  const scroll = createAutoScroll()
  scroll.update(100, 200)
  nextFrame()
  scroll.update(100, 60)
  nextFrame()
  scroll.stop()
  scroll.update(100, 200)
  nextFrame()
  scroll.update(260, 20)
  nextFrame()
  expect(list.scrollTop).toBe(300)
  scroll.stop()
})

test("a drag that never was over the list leaves it alone", () => {
  const list = mountList()
  const scroll = createAutoScroll()
  scroll.update(100, -20)
  nextFrame()
  expect(list.scrollTop).toBe(300)
  scroll.stop()
})

test("onScroll hears how far each scroller has gone since the drag began", () => {
  const list = mountList()
  const onScroll = vi.fn()
  const scroll = createAutoScroll({ onScroll })
  scroll.update(100, 100)
  nextFrame()
  nextFrame()
  expect(onScroll).toHaveBeenLastCalledWith({
    scrolled: [{ scroller: list, x: 0, y: -36 }],
  })
  scroll.stop()
})

test("an inset moves the edge past a sticky header", () => {
  const list = mountList()
  const plain = createAutoScroll()
  plain.update(100, 180)
  nextFrame()
  plain.stop()
  expect(list.scrollTop).toBe(300)
  const inset = createAutoScroll({
    inset: (el) => (el === list ? { top: 40 } : 0),
  })
  inset.update(100, 180)
  nextFrame()
  inset.stop()
  expect(list.scrollTop).toBeLessThan(300)
})
