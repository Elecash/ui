// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import {
  triggerMenu,
  type TriggerMenuOptions,
} from "../src/components/trigger-menu/trigger-menu"
import { mount } from "../src/testing/mount"
import { fakeEditor } from "./fake-editor"
import { kept } from "./kept"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
})

Element.prototype.getAnimations ??= () => []

const items = Array.from({ length: 100 }, (_, index) => ({
  value: `item-${index + 1}`,
  label: `Item ${index + 1}`,
}))

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
const key = (name: string) => new KeyboardEvent("keydown", { key: name })

function setup(options: Partial<TriggerMenuOptions> = {}) {
  const editor = fakeEditor()
  const heard: [unknown, number, Event | undefined][] = []
  const instance = kept(
    triggerMenu({
      id: "menu",
      editor,
      triggers: [{ char: "@", items }],
      onHighlight: (value, { index, event }) =>
        heard.push([value, index, event]),
      ...options,
    })
  )
  cleanups.push(() => instance.destroy())
  const press = (name: string) => {
    const event = key(name)
    instance.api.internal.onKeyDown(event)
    return event
  }
  return { editor, instance, heard, press }
}

test("onHighlight reports the first match once the menu opens, with its index", () => {
  const { editor, heard } = setup()
  editor.type("@")
  expect(heard.at(-1)).toEqual(["item-1", 0, undefined])
})

test("onHighlight reports each arrow key with the item's index among the visible items and the key's event", () => {
  const { editor, heard, press } = setup()
  editor.type("@10")
  expect(heard.at(-1)?.slice(0, 2)).toEqual(["item-10", 0])
  const down = press("ArrowDown")
  expect(heard.at(-1)).toEqual(["item-100", 1, down])
  const up = press("ArrowUp")
  expect(heard.at(-1)).toEqual(["item-10", 0, up])
})

test("ArrowUp from the first item wraps to the last, and onHighlight reports its index in the whole list", () => {
  const { editor, heard, press } = setup()
  editor.type("@")
  press("ArrowUp")
  expect(heard.at(-1)?.slice(0, 2)).toEqual(["item-100", 99])
})

test("an item placed by index says its place in the whole list, and the list's size follows the query", async () => {
  const editor = fakeEditor()
  const menu = mount(
    triggerMenu,
    { editor, triggers: [{ char: "@", items }] },
    `<root><content><list><item value="item-50" label="Item 50" index="49">Item 50</item></list></content></root>`
  )
  cleanups.push(() => menu.unmount())
  editor.type("@")
  await tick()
  const row = menu.part("item", "item-50")!
  expect(row.getAttribute("aria-posinset")).toBe("50")
  expect(row.getAttribute("aria-setsize")).toBe("100")
  editor.type("50")
  await tick()
  expect(row.getAttribute("aria-setsize")).toBe("1")
})

test("an item without an index leaves its position to the list", async () => {
  const editor = fakeEditor()
  const menu = mount(
    triggerMenu,
    { editor, triggers: [{ char: "@" }] },
    `<root><content><list><item value="ada" label="Ada">Ada</item></list></content></root>`
  )
  cleanups.push(() => menu.unmount())
  editor.type("@")
  await tick()
  const row = menu.part("item", "ada")!
  expect(row.hasAttribute("aria-posinset")).toBe(false)
  expect(row.hasAttribute("aria-setsize")).toBe(false)
})
