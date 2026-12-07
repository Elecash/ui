// @vitest-environment jsdom
// Every list whose items web.css outlines for keyboard use writes
// data-modality, so a pointer resting on an item shows the fill alone.
import { afterEach, expect, test } from "vitest"
import { command } from "../src/components/command/command"
import { listbox } from "../src/components/listbox/listbox-root"
import { menu } from "../src/components/menu/menu"
import { triggerMenu } from "../src/components/trigger-menu/trigger-menu"
import {
  modalityOf,
  sourceOf,
  trackModality,
} from "../src/foundation/kernel/modality"
import { bind } from "../src/foundation/kernel/part"
import { mount } from "../src/testing/mount"
import { fakeEditor } from "./fake-editor"

Element.prototype.getAnimations ??= () => []

const cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
  document.body.replaceChildren()
})

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

async function rest(el: Element) {
  for (const x of [10, 20]) {
    el.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerType: "mouse",
        clientX: x,
        clientY: 10,
      })
    )
  }
  await tick()
}

// A press on the page, so only the focus coming in can make a list keyboard.
// A press with no size and no pressure is a screen reader's.
function pressPage({ virtual = false } = {}) {
  sourceOf()
  const size = virtual ? 0 : 1
  document.body.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      pointerType: "mouse",
      width: size,
      height: size,
      pressure: virtual ? 0 : 0.5,
    })
  )
  expect(sourceOf()).toBe(virtual ? "virtual" : "mouse")
}

test("a menu opened from the keyboard is keyboard until the pointer moves on it", async () => {
  const view = mount(
    menu,
    {},
    `<div><trigger>Edit</trigger><content><item value="copy">Copy</item><item value="paste">Paste</item></content></div>`
  )
  cleanups.push(view.unmount)
  view.part("trigger")!.focus()
  await view.keys("ArrowDown")
  await view.settle()
  const content = view.part("content")!
  expect(content.getAttribute("data-modality")).toBe("keyboard")
  await rest(content.querySelectorAll('[role="menuitem"]')[1]!)
  expect(content.getAttribute("data-modality")).toBe("pointer")
  await view.keys("ArrowDown")
  expect(content.getAttribute("data-modality")).toBe("keyboard")
})

test("ArrowRight into a submenu the pointer opened makes it keyboard", async () => {
  const root = mount(
    menu,
    { delay: 0 },
    `<div><trigger>Edit</trigger><content><item value="undo">Undo</item><div data-submenu></div></content></div>`
  )
  const sub = mount(
    menu,
    { parent: root.api, delay: 0 },
    `<span><trigger>Find</trigger><content><item value="find">Find…</item></content></span>`
  )
  cleanups.push(sub.unmount, root.unmount)
  root.part("content")!.querySelector("[data-submenu]")!.append(sub.root)
  await root.click(root.part("trigger")!)
  await root.hover(sub.part("trigger")!)
  await new Promise((resolve) => setTimeout(resolve, 50))
  await sub.settle()
  expect(sub.state.open).toBe(true)
  const content = sub.part("content")!
  expect(content.getAttribute("data-modality")).toBe("pointer")
  sub.part("trigger")!.focus()
  await root.keys("ArrowRight")
  expect(content.getAttribute("data-modality")).toBe("keyboard")
})

test("a hover, a mouse or a pen is pointer, and a screen reader's press is keyboard", () => {
  expect(modalityOf("hover")).toBe("pointer")
  expect(modalityOf("mouse")).toBe("pointer")
  expect(modalityOf("pen")).toBe("pointer")
  expect(modalityOf("keyboard")).toBe("keyboard")
  expect(modalityOf("virtual")).toBe("keyboard")
})

test("a command follows the keyboard in its search field and the pointer on its list", async () => {
  pressPage()
  const view = mount(
    command,
    {},
    `<root><input aria-label="Search commands"><list><item value="calendar">Calendar</item><item value="emoji">Emoji</item></list></root>`
  )
  cleanups.push(view.unmount)
  expect(view.root.hasAttribute("data-modality")).toBe(false)
  await view.keys("Tab")
  expect(document.activeElement).toBe(view.part("input"))
  expect(view.root.getAttribute("data-modality")).toBe("keyboard")
  await rest(view.part("item", "emoji")!)
  expect(view.root.getAttribute("data-modality")).toBe("pointer")
  await view.keys("ArrowDown")
  expect(view.root.getAttribute("data-modality")).toBe("keyboard")
  view.part("input")!.blur()
  expect(view.root.hasAttribute("data-modality")).toBe(false)
})

test("a virtual focus listbox is keyboard when tabbed into, and pointer when focused after a press", async () => {
  pressPage()
  const view = mount(
    listbox,
    { virtualFocus: true },
    `<root aria-label="Letter"><item value="a">A</item><item value="b">B</item></root>`
  )
  cleanups.push(view.unmount)
  expect(view.root.hasAttribute("data-modality")).toBe(false)
  await view.keys("Tab")
  expect(document.activeElement).toBe(view.root)
  expect(view.root.getAttribute("data-modality")).toBe("keyboard")
  await rest(view.part("item", "b")!)
  expect(view.root.getAttribute("data-modality")).toBe("pointer")
  await view.keys("ArrowDown")
  expect(view.root.getAttribute("data-modality")).toBe("keyboard")
  view.root.blur()
  expect(view.root.hasAttribute("data-modality")).toBe(false)
  pressPage()
  view.root.focus()
  expect(view.root.getAttribute("data-modality")).toBe("pointer")
})

test("a listbox focused after a screen reader's press is keyboard", async () => {
  pressPage()
  const view = mount(
    listbox,
    { virtualFocus: true },
    `<root aria-label="Letter"><item value="a">A</item></root>`
  )
  cleanups.push(view.unmount)
  expect(view.root.hasAttribute("data-modality")).toBe(false)
  pressPage({ virtual: true })
  view.root.focus()
  expect(view.root.getAttribute("data-modality")).toBe("keyboard")
})

test("keys inside a closed shadow root count", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const shadow = host.attachShadow({ mode: "closed" })
  const input = shadow.appendChild(document.createElement("input"))
  const content = shadow.appendChild(document.createElement("div"))
  const item = content.appendChild(document.createElement("div"))
  const stop = trackModality(content, "pointer", () => [input])
  cleanups.push(stop)
  const press = (el: Element) =>
    el.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        composed: true,
      })
    )
  press(input)
  expect(content.getAttribute("data-modality")).toBe("keyboard")
  content.setAttribute("data-modality", "pointer")
  press(item)
  expect(content.getAttribute("data-modality")).toBe("keyboard")
})

test("a trigger menu follows keys in its editor and the pointer on its list", async () => {
  const editor = fakeEditor()
  const textarea = document.body.appendChild(document.createElement("textarea"))
  Object.assign(editor, { element: textarea })
  const instance = triggerMenu({
    id: "mentions",
    editor,
    triggers: [{ char: "@" }],
  })
  const content = document.body.appendChild(document.createElement("div"))
  const list = content.appendChild(document.createElement("div"))
  const item = list.appendChild(document.createElement("div"))
  item.id = "mentions-ada"
  cleanups.push(
    bind(instance.part("content"), content),
    bind(instance.part("list"), list),
    bind(instance.part("item", { value: "ada", label: "Ada" }), item),
    () => instance.destroy()
  )
  await tick()
  editor.type("@")
  await tick()
  expect(content.getAttribute("data-modality")).toBe("keyboard")
  await rest(item)
  expect(content.getAttribute("data-modality")).toBe("pointer")
  textarea.dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })
  )
  expect(content.getAttribute("data-modality")).toBe("keyboard")
})
