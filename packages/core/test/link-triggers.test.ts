// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { accordion } from "../src/components/accordion/accordion"
import { collapsible } from "../src/components/collapsible/collapsible"
import { bind } from "../src/foundation/kernel/part"
import type { Part } from "../src/foundation/kernel/primitive-types"

afterEach(() => document.body.replaceChildren())

function renderLink(part: Part) {
  const link = document.body.appendChild(document.createElement("a"))
  link.href = "#more"
  bind(part, link)
  return link
}

const space = () =>
  new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })
const spaceUp = () =>
  new KeyboardEvent("keyup", { key: " ", bubbles: true, cancelable: true })

test("Space on a collapsible trigger rendered as a link toggles it, since it's a button", () => {
  const instance = collapsible({ id: "x" })
  const link = renderLink(instance.part("trigger"))
  expect(link.getAttribute("role")).toBe("button")
  const event = space()
  link.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  link.dispatchEvent(spaceUp())
  expect(instance.api.isOpen()).toBe(true)
})

test("Space on an accordion trigger rendered as a link expands its item", () => {
  const instance = accordion({ id: "a" })
  instance.part("item", { value: "one" })
  const link = renderLink(instance.part("trigger", { value: "one" }))
  link.dispatchEvent(space())
  link.dispatchEvent(spaceUp())
  expect(instance.api.getValue()).toEqual(["one"])
})

test("Space on a link that stays a link is left to the browser", () => {
  const instance = collapsible({ id: "x" })
  const link = document.body.appendChild(document.createElement("a"))
  link.href = "#more"
  link.setAttribute("role", "link")
  bind(instance.part("trigger"), link)
  const event = space()
  link.dispatchEvent(event)
  link.dispatchEvent(spaceUp())
  expect(event.defaultPrevented).toBe(false)
  expect(instance.api.isOpen()).toBe(false)
})
