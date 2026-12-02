// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import {
  ariaKeyshortcuts,
  formatShortcut,
} from "../src/foundation/platform/platform"
import { createShortcuts } from "../src/foundation/shortcuts/create-shortcuts"

afterEach(() => {
  document.body.replaceChildren()
})

const press = (target: Element, init: KeyboardEventInit) => {
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

const field = () => {
  const input = document.createElement("input")
  document.body.append(input)
  return input
}

test("one registration runs for each of its shortcuts", () => {
  const set = createShortcuts()
  const redo = vi.fn()
  set.register("ctrl+shift+z ctrl+y", redo)
  press(document.body, {
    key: "z",
    code: "KeyZ",
    ctrlKey: true,
    shiftKey: true,
  })
  press(document.body, { key: "y", code: "KeyY", ctrlKey: true })
  press(document.body, { key: "z", code: "KeyZ", ctrlKey: true })
  expect(redo).toHaveBeenCalledTimes(2)
  set.destroy()
})

test("a hint shows the first of several shortcuts, and aria-keyshortcuts lists them all", () => {
  const text = formatShortcut("mod+shift+z mod+y", false)
  expect(text.replace(/[⁦⁩]/g, "")).toBe("Ctrl+Shift+Z")
  expect(ariaKeyshortcuts("mod+shift+z mod+y", false)).toBe(
    "Control+Shift+Z Control+Y"
  )
  expect(formatShortcut(" mod+y", false).replace(/[⁦⁩]/g, "")).toBe("Ctrl+Y")
  expect(ariaKeyshortcuts("mod+z\n  mod+y ", false)).toBe("Control+Z Control+Y")
  const set = createShortcuts()
  set.register("delete backspace", () => {}, { description: "Delete" })
  expect(set.list()[0]).toMatchObject({
    keys: "delete backspace",
    ariaKeyshortcuts: "Delete Backspace",
  })
  set.destroy()
})

test("of several shortcuts, only the ones with Command, Control or Option run in a text field", () => {
  const set = createShortcuts()
  const find = vi.fn()
  set.register("/ ctrl+f", find)
  const input = field()
  expect(press(input, { key: "/", code: "Slash" })).toBe(false)
  expect(press(input, { key: "f", code: "KeyF", ctrlKey: true })).toBe(true)
  expect(find).toHaveBeenCalledTimes(1)
  set.destroy()
})

test("allowInInput false keeps a shortcut with Control out of text fields", () => {
  const set = createShortcuts()
  const undo = vi.fn()
  set.register("ctrl+z", undo, { allowInInput: false })
  expect(press(field(), { key: "z", code: "KeyZ", ctrlKey: true })).toBe(false)
  expect(undo).not.toHaveBeenCalled()
  expect(press(document.body, { key: "z", code: "KeyZ", ctrlKey: true })).toBe(
    true
  )
  expect(undo).toHaveBeenCalledTimes(1)
  set.destroy()
})

test("allowInInput modifier is the default: Control runs in a text field and a plain key doesn't", () => {
  const set = createShortcuts()
  const save = vi.fn()
  const next = vi.fn()
  set.register("ctrl+s", save, { allowInInput: "modifier" })
  set.register("j", next, { allowInInput: "modifier" })
  const input = field()
  press(input, { key: "s", code: "KeyS", ctrlKey: true })
  press(input, { key: "j", code: "KeyJ" })
  expect(save).toHaveBeenCalledTimes(1)
  expect(next).not.toHaveBeenCalled()
  set.destroy()
})

test("the same shortcut in two registrations warns, in whichever place each lists it", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const set = createShortcuts()
  set.register("delete backspace", () => {})
  set.register("mod+d", () => {})
  expect(warn).not.toHaveBeenCalled()
  set.register("backspace", () => {})
  expect(warn).toHaveBeenCalledTimes(1)
  set.destroy()
  warn.mockRestore()
})
