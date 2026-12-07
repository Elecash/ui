// @vitest-environment jsdom
// A part with a button's role and a press, rendered as anything but a button,
// presses on Enter and Space the way a native button does.
import { afterEach, expect, test } from "vitest"
import { collapsible } from "../src/components/collapsible/collapsible"
import { datePicker } from "../src/components/date-picker/date-picker"
import { popover } from "../src/components/popover/popover"
import { navigationMenu } from "../src/components/navigation-menu/navigation-menu"
import { attrs, bind } from "../src/foundation/kernel/part"
import { bindButtonElement } from "../src/foundation/platform/button"
import { definePrimitive } from "../src/foundation/kernel/primitive"

const pressed: string[] = []

const card = definePrimitive({
  name: "card",
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      role: "button",
      focus: "tab-stop",
      press: () => pressed.push("card"),
      attrs: () => ({ tabindex: "0", "aria-label": "Card" }),
    }),
  }),
})

const button = definePrimitive({
  name: "button",
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      role: "button",
      focus: "tab-stop",
      press: () => pressed.push("button"),
    }),
  }),
})

afterEach(() => {
  pressed.length = 0
  document.body.replaceChildren()
})

function render(tag: string, namespace?: string) {
  const el = namespace
    ? document.createElementNS(namespace, tag)
    : document.createElement(tag)
  const part = card({ id: "c" }).part("root")
  for (const [name, value] of Object.entries(attrs(part))) {
    if (value !== undefined) {
      el.setAttribute(name, value)
    }
  }
  document.body.append(el)
  bind(part, el as HTMLElement)
  return el
}

const key = (el: Element, type: "keydown" | "keyup", key: string) => {
  const event = new KeyboardEvent(type, {
    key,
    bubbles: true,
    cancelable: true,
  })
  el.dispatchEvent(event)
  return event
}

test("Enter presses as it goes down, and Space as it comes up", () => {
  const el = render("div")
  key(el, "keydown", "Enter")
  expect(pressed).toEqual(["card"])
  expect(key(el, "keydown", " ").defaultPrevented).toBe(true)
  expect(pressed).toEqual(["card"])
  key(el, "keyup", " ")
  expect(pressed).toEqual(["card", "card"])
})

test("an SVG group presses on Enter and Space too", () => {
  const el = render("g", "http://www.w3.org/2000/svg")
  key(el, "keydown", "Enter")
  key(el, "keydown", " ")
  key(el, "keyup", " ")
  expect(pressed).toEqual(["card", "card"])
})

test("a native button is left to press itself", () => {
  const el = render("button")
  key(el, "keydown", "Enter")
  key(el, "keydown", " ")
  key(el, "keyup", " ")
  expect(pressed).toEqual([])
})

test("a keydown something else handled presses nothing", () => {
  const el = render("div")
  el.addEventListener("keydown", (event) => event.preventDefault(), {
    capture: true,
  })
  key(el, "keydown", "Enter")
  key(el, "keydown", " ")
  key(el, "keyup", " ")
  expect(pressed).toEqual([])
})

test("another key released while Space is held leaves Space to press", () => {
  const el = render("div")
  key(el, "keydown", " ")
  key(el, "keydown", "Shift")
  key(el, "keyup", "Shift")
  key(el, "keyup", " ")
  expect(pressed).toEqual(["card"])
})

test("a button part and another on the same element press once for each key", () => {
  const el = render("div")
  bind(button({ id: "b" }).part("root"), el as HTMLElement)
  key(el, "keydown", " ")
  key(el, "keyup", " ")
  expect(pressed).toEqual(["card", "button"])
  key(el, "keydown", "Enter")
  expect(pressed).toEqual(["card", "button", "card", "button"])
})

test("a link that says it's a button presses on Space, and follows itself on Enter", () => {
  const el = render("a")
  el.setAttribute("href", "#")
  key(el, "keydown", "Enter")
  expect(pressed).toEqual([])
  expect(key(el, "keydown", " ").defaultPrevented).toBe(true)
  key(el, "keyup", " ")
  expect(pressed).toEqual(["card"])
})

test("a collapsible trigger rendered as a div opens on Enter, and on Space as it comes up", () => {
  const instance = collapsible({ id: "x" })
  const el = document.body.appendChild(document.createElement("div"))
  bind(instance.part("trigger"), el)
  key(el, "keydown", "Enter")
  expect(instance.api.isOpen()).toBe(true)
  key(el, "keydown", " ")
  expect(instance.api.isOpen()).toBe(true)
  key(el, "keyup", " ")
  expect(instance.api.isOpen()).toBe(false)
})

test("a held Enter on a div trigger opens it once", () => {
  const instance = collapsible({ id: "x" })
  const el = document.body.appendChild(document.createElement("div"))
  bind(instance.part("trigger"), el)
  key(el, "keydown", "Enter")
  el.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true })
  )
  expect(instance.api.isOpen()).toBe(true)
})

test("a disabled collapsible's div trigger ignores Enter and Space", () => {
  const instance = collapsible({ id: "x", disabled: true })
  const el = document.body.appendChild(document.createElement("div"))
  el.setAttribute("aria-disabled", "true")
  bind(instance.part("trigger"), el)
  key(el, "keydown", "Enter")
  key(el, "keydown", " ")
  key(el, "keyup", " ")
  expect(instance.api.isOpen()).toBe(false)
})

const hint = definePrimitive({
  name: "hint",
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({
    trigger: slot({ press: () => pressed.push("hint") }),
  }),
})

function renderHint(tag: string) {
  const el = document.body.appendChild(document.createElement(tag))
  bind(hint({ id: "h" }).part("trigger"), el)
  return el
}

test("a part that leaves its role keeps Enter and Space from a text field", () => {
  const el = renderHint("input")
  el.setAttribute("role", "button")
  key(el, "keydown", "Enter")
  expect(key(el, "keydown", " ").defaultPrevented).toBe(false)
  key(el, "keyup", " ")
  expect(pressed).toEqual([])
})

test("a part that leaves its role presses only once its element says it's a button", () => {
  const el = renderHint("div")
  expect(key(el, "keydown", " ").defaultPrevented).toBe(false)
  key(el, "keyup", " ")
  key(el, "keydown", "Enter")
  expect(pressed).toEqual([])
  el.setAttribute("role", "button")
  key(el, "keydown", "Enter")
  expect(pressed).toEqual(["hint"])
})

test("a declared role presses before its attribute renders", () => {
  const el = document.body.appendChild(document.createElement("span"))
  bind(card({ id: "c" }).part("root"), el)
  expect(el.hasAttribute("role")).toBe(false)
  key(el, "keydown", "Enter")
  expect(pressed).toEqual(["card"])
})

test("a popover trigger leaves a link a link, and one rendered as a div is a focusable button that opens on Enter once", () => {
  const instance = popover({ id: "p" })
  const content = Object.assign(document.createElement("div"), {
    getAnimations: () => [],
  })
  content.setAttribute("aria-label", "Details")
  const el = document.body.appendChild(document.createElement("div"))
  const link = document.body.appendChild(document.createElement("a"))
  link.href = "#details"
  document.body.append(content)
  bind(instance.part("trigger", { id: "a" }), el)
  bind(instance.part("trigger", { id: "b" }), link)
  bind(instance.part("content"), content)
  expect(el.getAttribute("role")).toBe("button")
  expect(el.getAttribute("tabindex")).toBe("0")
  expect(link.hasAttribute("role")).toBe(false)
  expect(link.hasAttribute("tabindex")).toBe(false)
  expect(key(link, "keydown", "Enter").defaultPrevented).toBe(false)
  expect(instance.api.isOpen()).toBe(false)
  key(el, "keydown", "Enter")
  el.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true })
  )
  expect(instance.api.isOpen()).toBe(true)
  instance.destroy()
})

test("a navigation menu trigger rendered as a div is a button that opens on Enter and Space", () => {
  const menu = navigationMenu({ id: "nav" })
  menu.part("item", { value: "products" })
  const el = document.body.appendChild(document.createElement("div"))
  bind(menu.part("trigger", { value: "products" }), el)
  expect(el.getAttribute("role")).toBe("button")
  expect(el.getAttribute("tabindex")).toBe("0")
  key(el, "keydown", "Enter")
  expect(menu.api.getValue()).toBe("products")
  key(el, "keydown", " ")
  key(el, "keyup", " ")
  expect(menu.api.getValue()).toBe(null)
  menu.destroy()
})

test("a navigation menu trigger rendered as a link stays a link", () => {
  const menu = navigationMenu({ id: "nav" })
  menu.part("item", { value: "docs" })
  const link = document.body.appendChild(document.createElement("a"))
  link.href = "/docs"
  bind(menu.part("trigger", { value: "docs" }), link)
  expect(link.hasAttribute("role")).toBe(false)
  expect(link.hasAttribute("tabindex")).toBe(false)
  menu.destroy()
})

test("a date picker trigger rendered as a div is a focusable button that opens on Enter", () => {
  const picker = datePicker({ id: "d" })
  const content = Object.assign(document.createElement("div"), {
    getAnimations: () => [],
  })
  content.setAttribute("aria-label", "Choose a date")
  const el = document.body.appendChild(document.createElement("div"))
  document.body.append(content)
  bind(picker.part("trigger"), el)
  bind(picker.part("content"), content)
  expect(el.getAttribute("role")).toBe("button")
  expect(el.getAttribute("tabindex")).toBe("0")
  key(el, "keydown", "Enter")
  expect(picker.api.isOpen()).toBe(true)
  picker.destroy()
})

test("a trigger rendered as an anchor without an href gets a tab stop, though browsers report one", () => {
  const anchor = document.body.appendChild(document.createElement("a"))
  Object.defineProperty(anchor, "tabIndex", { value: 0 })
  bindButtonElement(anchor)
  expect(anchor.getAttribute("role")).toBe("button")
  expect(anchor.getAttribute("tabindex")).toBe("0")
})

test("a trigger rendered as a field keeps its own role and keys", () => {
  for (const tag of ["input", "textarea", "select"]) {
    const field = document.body.appendChild(document.createElement(tag))
    bindButtonElement(field)
    expect(field.hasAttribute("role")).toBe(false)
    expect(field.hasAttribute("tabindex")).toBe(false)
  }
})
