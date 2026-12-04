// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { combobox as bareCombobox } from "../src/components/combobox/combobox"
import { comboboxTrigger } from "../src/components/combobox/combobox-parts"
import { mount } from "../src/testing"

const combobox = Object.assign(
  (options: Parameters<typeof bareCombobox>[0]) => {
    const instance = bareCombobox(options)
    instance.use(comboboxTrigger)
    return instance
  },
  bareCombobox,
  { slots: { ...bareCombobox.slots, trigger: {} } }
) as typeof bareCombobox

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never
Element.prototype.animate ??= function () {
  return {
    finished: Promise.resolve(),
    onfinish: null,
    cancel() {},
    finish() {},
    pause() {},
    play() {},
    commitStyles() {},
  } as never
}

afterEach(() => document.body.replaceChildren())

const items = `<list><item value="jp" label="Japan">Japan</item><item value="de" label="Germany">Germany</item></list>`

function search(input: HTMLInputElement, text: string) {
  input.value = text
  input.dispatchEvent(new InputEvent("input", { bubbles: true }))
}

test("deleting the search in a popup keeps the selection after focus leaves", async () => {
  const onValueChange = vi.fn()
  const view = mount(
    combobox,
    { defaultValue: "jp", onValueChange },
    `<root><trigger aria-label="Country"></trigger><content><input aria-label="Search" />${items}</content></root>`
  )
  await view.click(view.part("trigger")!)
  const input = view.part("input") as HTMLInputElement
  input.focus()
  search(input, "ger")
  search(input, "")
  expect(view.state.value).toBe("jp")
  document.body.appendChild(document.createElement("button")).focus()
  expect(view.state.open).toBe(false)
  expect(view.state.value).toBe("jp")
  expect(onValueChange).not.toHaveBeenCalled()
  view.unmount()
})

test("deleting the text in an input outside the popup clears the selection", async () => {
  const view = mount(
    combobox,
    { defaultValue: "jp" },
    `<root><input aria-label="Country" /><content>${items}</content></root>`
  )
  const input = view.part("input") as HTMLInputElement
  input.focus()
  search(input, "")
  document.body.appendChild(document.createElement("button")).focus()
  expect(view.state.value).toBe(null)
  view.unmount()
})

test("deleting the text in an input a sheet moved into its header clears the selection", async () => {
  const view = mount(
    combobox,
    { defaultValue: "jp", presentation: "sheet" },
    `<root><trigger aria-label="Country"></trigger><content><header><input aria-label="Country" /></header>${items}</content></root>`
  )
  await view.click(view.part("trigger")!)
  const input = view.part("input") as HTMLInputElement
  input.focus()
  search(input, "")
  expect(view.state.value).toBe(null)
  view.unmount()
})
