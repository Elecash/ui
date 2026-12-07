// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createScrollbarInput } from "../src/components/scroll-area/scroll-area-pointer"

const cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
  document.body.replaceChildren()
})

const pointer = (type: string, clientY: number) =>
  new PointerEvent(type, {
    clientY,
    button: 0,
    buttons: type === "pointerup" ? 0 : 1,
    bubbles: true,
    cancelable: true,
  })

// A track 100px long over content ten times as long as the viewport.
function dragThumb() {
  const viewport = document.createElement("div")
  const thumb = document.createElement("div")
  document.body.append(viewport, thumb)
  const scrollTo = vi.fn()
  const input = createScrollbarInput({
    viewport: () => viewport,
    metrics: {
      x: { position: 0, client: 100, scroll: 100 },
      y: { position: 0, client: 100, scroll: 1000 },
    },
    track: { x: 100, y: 100 },
    rtl: () => false,
    measure: () => {},
    readDirection: () => {},
    scrollTo,
    release: () => {},
    stopEasing: () => {},
    setDragging: () => {},
  })
  cleanups.push(input.bindThumb(thumb, "y"))
  thumb.dispatchEvent(pointer("pointerdown", 0))
  document.dispatchEvent(pointer("pointermove", 50))
  return scrollTo
}

test("Escape mid thumb drag puts the content back", () => {
  const scrollTo = dragThumb()
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", cancelable: true })
  )
  expect(scrollTo).toHaveBeenCalledTimes(2)
  expect(scrollTo.mock.calls[0][1]).toBeGreaterThan(0)
  expect(scrollTo).toHaveBeenLastCalledWith("y", 0)
})

test("the window losing focus mid thumb drag leaves the content where the drag put it", () => {
  const scrollTo = dragThumb()
  window.dispatchEvent(new FocusEvent("blur"))
  document.dispatchEvent(pointer("pointerup", 50))
  expect(scrollTo).toHaveBeenCalledTimes(1)
  expect(scrollTo.mock.calls[0][1]).toBeGreaterThan(0)
})
