// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { pushLayer } from "../src/foundation/platform/layers"
import { createShortcuts } from "../src/foundation/shortcuts/create-shortcuts"

afterEach(() => document.body.replaceChildren())

const press = (target: Element, key = "k") => {
  const view = target.ownerDocument.defaultView as Window & typeof globalThis
  target.dispatchEvent(
    new view.KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
    })
  )
}

test("a shortcut whose element is in an iframe hears the keys pressed there, and not the page's", () => {
  const frame = document.body.appendChild(document.createElement("iframe"))
  const doc = frame.contentDocument!
  const trigger = doc.body.appendChild(doc.createElement("button"))
  const shortcuts = createShortcuts()
  const handler = vi.fn()
  const off = shortcuts.register("k", handler, { layer: trigger })
  press(trigger)
  expect(handler).toHaveBeenCalledOnce()
  press(document.body)
  expect(handler).toHaveBeenCalledOnce()
  off()
  press(trigger)
  expect(handler).toHaveBeenCalledOnce()
  shortcuts.destroy()
})

test("a page shortcut doesn't hear keys pressed in an iframe", () => {
  const frame = document.body.appendChild(document.createElement("iframe"))
  const doc = frame.contentDocument!
  const trigger = doc.body.appendChild(doc.createElement("button"))
  const shortcuts = createShortcuts()
  const page = vi.fn()
  shortcuts.register("k", page)
  shortcuts.register("j", () => {}, { layer: trigger })
  press(trigger)
  expect(page).not.toHaveBeenCalled()
  press(document.body)
  expect(page).toHaveBeenCalledOnce()
  shortcuts.destroy()
})

test("in an iframe, Escape closes a popup opened there before a shortcut that listened first", () => {
  const frame = document.body.appendChild(document.createElement("iframe"))
  const doc = frame.contentDocument!
  const trigger = doc.body.appendChild(doc.createElement("button"))
  const shortcuts = createShortcuts()
  const shortcut = vi.fn()
  shortcuts.register("escape", shortcut, { layer: trigger })
  const popup = doc.body.appendChild(doc.createElement("div"))
  const onEscape = vi.fn()
  const pop = pushLayer({
    el: popup,
    contains: (target) => popup.contains(target),
    active: () => true,
    modal: false,
    onEscape,
  })
  press(popup, "Escape")
  expect(onEscape).toHaveBeenCalledOnce()
  expect(shortcut).not.toHaveBeenCalled()
  pop()
  press(trigger, "Escape")
  expect(shortcut).toHaveBeenCalledOnce()
  shortcuts.destroy()
})

test("an iframe's key listener stays while one of its shortcuts is left, and goes with the last", () => {
  const frame = document.body.appendChild(document.createElement("iframe"))
  const doc = frame.contentDocument!
  const trigger = doc.body.appendChild(doc.createElement("button"))
  const add = vi.spyOn(doc, "addEventListener")
  const remove = vi.spyOn(doc, "removeEventListener")
  const shortcuts = createShortcuts()
  const first = vi.fn()
  const second = vi.fn()
  const offFirst = shortcuts.register("k", first, { layer: trigger })
  const offSecond = shortcuts.register("j", second, { layer: () => trigger })
  expect(add.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(1)
  offFirst()
  expect(remove).not.toHaveBeenCalled()
  press(trigger, "j")
  expect(second).toHaveBeenCalledOnce()
  offSecond()
  expect(remove.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(
    1
  )
  press(trigger, "j")
  expect(second).toHaveBeenCalledOnce()
  shortcuts.destroy()
})
