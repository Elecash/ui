// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { command } from "../src/components/command/command"
import { dialog } from "../src/components/dialog/dialog"
import { popover } from "../src/components/popover/popover"
import { mount } from "../src/testing"

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

const nests = (warn: { mock: { calls: unknown[][] } }) =>
  warn.mock.calls.some((call) => String(call[0]).includes("nests forms"))

test("Enter in a command search with nothing highlighted submits no form", async () => {
  const view = mount(
    command,
    {},
    `<form><input aria-label="Search" /><list><item value="name">Name</item></list></form>`
  )
  const search = view.part("input") as HTMLInputElement
  search.focus()
  search.value = "zzz"
  search.dispatchEvent(new Event("input", { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(view.root.querySelector("[data-highlighted]")).toBe(null)
  const enter = new KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
  })
  search.dispatchEvent(enter)
  expect(enter.defaultPrevented).toBe(true)
  view.unmount()
})

test.each([
  ["holding a form, warns", "<form><input /></form>", true],
  ["holding only fields, stays quiet", "<input />", false],
])("a popover rendered inside a form, %s", (_, inner, warned) => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const view = mount(
    popover,
    { defaultOpen: true },
    `<form><trigger>Filter</trigger><content>${inner}</content></form>`
  )
  expect(nests(warn)).toBe(warned)
  view.unmount()
})

test("a dialog rendered inside a form says its fields belong to that form", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const view = mount(
    dialog,
    { defaultOpen: true },
    `<form><trigger>Edit</trigger><content><input /></content></form>`
  )
  const message = warn.mock.calls.map((call) => String(call[0])).join("\n")
  expect(message).toContain("its fields belong to that form")
  expect(nests(warn)).toBe(false)
  view.unmount()
})

test.each([
  ["closes the dialog", false, [false]],
  ["whose submit is prevented leaves the dialog open", true, []],
])("a method dialog form %s", (_, prevent, changes) => {
  const onOpenChange = vi.fn()
  const view = mount(
    dialog,
    { defaultOpen: true, onOpenChange },
    `<content><form method="dialog"><button value="save">Save</button></form></content>`
  )
  const form = view.root.querySelector("form")!
  form.addEventListener("submit", (event) => prevent && event.preventDefault())
  form.requestSubmit(form.querySelector("button"))
  expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual(changes)
  view.unmount()
})

test("a method dialog form whose submit a handler stops still closes the dialog", () => {
  vi.useFakeTimers()
  const onOpenChange = vi.fn()
  const view = mount(
    dialog,
    { defaultOpen: true, onOpenChange },
    `<content><form method="dialog"><button value="save">Save</button></form></content>`
  )
  const form = view.root.querySelector("form")!
  form.addEventListener("submit", (event) => event.stopPropagation())
  form.requestSubmit(form.querySelector("button"))
  vi.runAllTimers()
  expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([false])
  view.unmount()
  vi.useRealTimers()
})
