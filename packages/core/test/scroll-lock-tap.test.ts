// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { lockScroll } from "../src/foundation/popups/modal"

let release = () => {}
let button: HTMLButtonElement
let clicks = 0

beforeEach(() => {
  vi.spyOn(navigator, "platform", "get").mockReturnValue("iPad")
  const dialog = document.createElement("dialog")
  button = document.createElement("button")
  button.addEventListener("click", () => clicks++)
  clicks = 0
  dialog.append(button)
  document.body.append(dialog)
  release = lockScroll(document, dialog)
})

afterEach(() => {
  release()
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

function touch(type: string, y: number, target: Element = button) {
  const point = { clientX: 10, clientY: y }
  const event = Object.assign(
    new Event(type, { bubbles: true, cancelable: true, composed: true }),
    type === "touchend"
      ? { touches: [], changedTouches: [point] }
      : { touches: [point], changedTouches: [point] }
  )
  target.dispatchEvent(event)
  return event.defaultPrevented
}

test("on iOS, a tap that wobbles on a modal's button still clicks once", () => {
  touch("touchstart", 10)
  expect(touch("touchmove", 12)).toBe(true)
  expect(touch("touchend", 12)).toBe(true)
  expect(clicks).toBe(1)
})

test("on iOS, a drag on a modal's button is stopped and doesn't click", () => {
  touch("touchstart", 10)
  expect(touch("touchmove", 12)).toBe(true)
  expect(touch("touchmove", 40)).toBe(true)
  expect(touch("touchend", 40)).toBe(false)
  expect(clicks).toBe(0)
})

test("on iOS, a tap that doesn't move is left to the browser", () => {
  touch("touchstart", 10)
  expect(touch("touchend", 10)).toBe(false)
  expect(clicks).toBe(0)
})

test("on iOS, a wobbling tap clicks once with two modals open", () => {
  const releaseInner = lockScroll(document, button.parentElement!)
  touch("touchstart", 10)
  touch("touchmove", 12)
  expect(touch("touchend", 12)).toBe(true)
  expect(clicks).toBe(1)
  releaseInner()
})

test("on iOS, a wobbling tap on an icon in a modal's button still clicks", () => {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  button.append(icon)
  touch("touchstart", 10, icon)
  touch("touchmove", 12, icon)
  expect(touch("touchend", 12, icon)).toBe(true)
  expect(clicks).toBe(1)
})

test("on iOS, a modal in a shadow root scrolls by touch and its wobbling taps click", () => {
  release()
  const host = document.body.appendChild(document.createElement("div"))
  const root = host.attachShadow({ mode: "open" })
  const dialog = root.appendChild(document.createElement("dialog"))
  const scroller = dialog.appendChild(document.createElement("div"))
  scroller.style.overflowY = "auto"
  Object.defineProperties(scroller, {
    scrollHeight: { value: 500 },
    clientHeight: { value: 100 },
  })
  const text = scroller.appendChild(document.createElement("p"))
  const close = dialog.appendChild(document.createElement("button"))
  close.addEventListener("click", () => clicks++)
  release = lockScroll(document, dialog)
  touch("touchstart", 10, text)
  expect(touch("touchmove", 40, text)).toBe(false)
  touch("touchend", 40, text)
  touch("touchstart", 10, close)
  touch("touchmove", 12, close)
  expect(touch("touchend", 12, close)).toBe(true)
  expect(clicks).toBe(1)
})
