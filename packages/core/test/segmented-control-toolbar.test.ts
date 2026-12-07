// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { segmentedControl } from "../src/components/segmented-control/segmented-control"
import { toolbar } from "../src/components/toolbar/toolbar"
import { applyAttrs } from "../src/foundation/kernel/live"
import { attrs, bind, subscribe } from "../src/foundation/kernel/part"
import type { Part } from "../src/foundation/kernel/primitive-types"
import { keys, settle } from "../src/testing/input"

const cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
  document.body.replaceChildren()
})

function render(part: Part, el: HTMLElement) {
  const sync = () => applyAttrs(el, attrs(part))
  sync()
  const unsubscribe = subscribe(part, sync)
  const unbind = bind(part, el)
  cleanups.push(() => {
    unbind?.()
    unsubscribe()
  })
  return el
}

function element(tag: string, parent: HTMLElement, text?: string) {
  const el = parent.appendChild(document.createElement(tag))
  el.textContent = text ?? null
  return el
}

async function mountToolbar({
  disabled,
  joins = () => true,
  toolbarDisabled = false,
}: {
  disabled?: string
  joins?: () => boolean
  toolbarDisabled?: boolean
} = {}) {
  const bar = toolbar({ id: "t", disabled: toolbarDisabled })
  const control = segmentedControl({
    id: "s",
    defaultValue: "draw",
    toolbar: () => (joins() ? bar.api.internal.scope : undefined),
  })
  cleanups.push(
    () => control.destroy(),
    () => bar.destroy()
  )
  const root = element("div", document.body)
  const group = element("div", root)
  const items = Object.fromEntries(
    ["select", "draw", "erase"].map((value) => [
      value,
      element("button", group, value),
    ])
  )
  const undo = root.insertBefore(document.createElement("button"), group)
  undo.textContent = "Undo"
  const redo = element("button", root, "Redo")
  const after = element("button", document.body, "After")
  render(bar.part("root"), root)
  render(bar.part("button", { id: "undo" }), undo)
  render(control.part("root", {}), group)
  for (const [value, el] of Object.entries(items)) {
    render(control.part("item", { value, disabled: value === disabled }), el)
  }
  render(bar.part("button", { id: "redo" }), redo)
  await settle()
  return { control, undo, redo, after, items }
}

test("a segmented control in a toolbar joins its one tab stop", async () => {
  const { undo, after, items } = await mountToolbar()
  const stops = [...document.querySelectorAll('[tabindex="0"]')]
  expect(stops).toEqual([undo])
  undo.focus()
  await keys(document, ["Tab"])
  expect(document.activeElement).toBe(after)
  expect(items.draw.getAttribute("tabindex")).toBe("-1")
})

test("arrows move through its items without checking them, and Space and Enter check", async () => {
  const { control, undo, redo, items } = await mountToolbar()
  undo.focus()
  await keys(document, ["ArrowRight"])
  expect(document.activeElement).toBe(items.select)
  expect(control.api.getValue()).toBe("draw")
  await keys(document, ["Space"])
  expect(control.api.getValue()).toBe("select")
  await keys(document, ["ArrowRight", "ArrowRight"])
  expect(document.activeElement).toBe(items.erase)
  expect(control.api.getValue()).toBe("select")
  await keys(document, ["Enter"])
  expect(control.api.getValue()).toBe("erase")
  await keys(document, ["ArrowRight"])
  expect(document.activeElement).toBe(redo)
  await keys(document, ["ArrowLeft"])
  expect(document.activeElement).toBe(items.erase)
  expect([...document.querySelectorAll('[tabindex="0"]')]).toEqual([
    items.erase,
  ])
})

test("focusing it from a controller skips a disabled checked item", async () => {
  const { control, items } = await mountToolbar({ disabled: "draw" })
  control.api.focus()
  expect(document.activeElement).toBe(items.select)
})

test("items bound before the toolbar keep their own arrow keys once it appears", async () => {
  let ready = false
  const { items } = await mountToolbar({ joins: () => ready })
  ready = true
  items.select.focus()
  await keys(document, ["ArrowRight"])
  expect(document.activeElement).toBe(items.draw)
  expect(Object.values(items).filter((el) => el.tabIndex === 0)).toEqual([
    items.draw,
  ])
})

test("in a disabled toolbar its items keep one tab stop and focus, but nothing checks them", async () => {
  const { control, undo, items } = await mountToolbar({ toolbarDisabled: true })
  expect([...document.querySelectorAll('[tabindex="0"]')]).toEqual([undo])
  expect(items.select.getAttribute("aria-disabled")).toBe("true")
  undo.focus()
  await keys(document, ["ArrowRight"])
  expect(document.activeElement).toBe(items.select)
  await keys(document, ["Space", "Enter"])
  expect(control.api.getValue()).toBe("draw")
})

test("a required control doesn't block its form while a disabled toolbar keeps it from being checked", () => {
  const required = (disabled: boolean) => {
    const bar = toolbar({ id: "t", disabled })
    const control = segmentedControl({
      id: "s",
      required: true,
      toolbar: () => bar.api.internal.scope,
    })
    return attrs(control.part("input", { value: "draw" })).required
  }
  expect(required(false)).toBe("")
  expect(required(true)).toBeUndefined()
})
