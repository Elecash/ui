// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { dialog } from "../src/components/dialog/dialog"
import { createShortcuts } from "../src/foundation/shortcuts/create-shortcuts"
import { mount } from "../src/testing/mount"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  document.body.replaceChildren()
})

function open(options: { modal: boolean }) {
  const root = mount(
    dialog,
    { defaultOpen: true, ...options },
    `<div><trigger>Open</trigger><content><button>Inside</button></content></div>`
  )
  unmounts.push(root.unmount)
  const outside = document.createElement("button")
  document.body.append(outside)
  return { root, outside }
}

function escape(target: HTMLElement) {
  const event = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

test("Escape with focus outside a non-modal dialog stays the page's", () => {
  const { root, outside } = open({ modal: false })
  outside.focus()
  expect(escape(outside).defaultPrevented).toBe(false)
  expect(root.state.open).toBe(true)
})

test("a page Escape shortcut runs while focus is outside a non-modal dialog", () => {
  const shortcuts = createShortcuts()
  const shortcut = vi.fn()
  const off = shortcuts.register("escape", shortcut)
  const { root, outside } = open({ modal: false })
  outside.focus()
  escape(outside)
  expect(shortcut).toHaveBeenCalledOnce()
  expect(root.state.open).toBe(true)
  off()
})

test("Escape inside a non-modal dialog closes it and is handled", () => {
  const { root } = open({ modal: false })
  const inside = root.part("content")!.querySelector("button")!
  inside.focus()
  expect(escape(inside).defaultPrevented).toBe(true)
  expect(root.state.open).toBe(false)
})

test("Escape outside a modal dialog still closes it", () => {
  const { root } = open({ modal: true })
  expect(escape(document.body).defaultPrevented).toBe(true)
  expect(root.state.open).toBe(false)
})

test("Escape inside a non-modal dialog closes it while a later one is open", () => {
  const { root: first } = open({ modal: false })
  const { root: second } = open({ modal: false })
  const inside = first.part("content")!.querySelector("button")!
  inside.focus()
  expect(escape(inside).defaultPrevented).toBe(true)
  expect(first.state.open).toBe(false)
  expect(second.state.open).toBe(true)
})
