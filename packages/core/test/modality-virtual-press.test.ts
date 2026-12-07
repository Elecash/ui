// @vitest-environment jsdom
// A screen reader's press inside a list keeps it in keyboard modality, since
// web.css draws the keyboard outline from it.
import { afterEach, expect, test } from "vitest"
import { trackModality } from "../src/foundation/kernel/modality"
import { trustSent } from "../src/foundation/kernel/trusted"

const sent = new WeakSet<Event>()
trustSent(sent)

afterEach(() => document.body.replaceChildren())

function press(el: Element, { virtual }: { virtual: boolean }) {
  const size = virtual ? 0 : 1
  const event = new PointerEvent("pointerdown", {
    bubbles: true,
    pointerType: "mouse",
    width: size,
    height: size,
    pressure: virtual ? 0 : 0.5,
  })
  sent.add(event)
  el.dispatchEvent(event)
}

test("a screen reader's press keeps keyboard modality, and a mouse press is pointer", () => {
  const list = document.body.appendChild(document.createElement("div"))
  const item = list.appendChild(document.createElement("div"))
  const stop = trackModality(list, "keyboard")
  press(item, { virtual: true })
  expect(list.getAttribute("data-modality")).toBe("keyboard")
  press(item, { virtual: false })
  expect(list.getAttribute("data-modality")).toBe("pointer")
  stop()
  expect(list.hasAttribute("data-modality")).toBe(false)
})
