// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { button } from "../src/components/button/button"
import { popover } from "../src/components/popover/popover"
import { applyAttrs } from "../src/foundation/kernel/live"
import { attrs, bind } from "../src/foundation/kernel/part"
import { mount } from "../src/testing/mount"

const mounts: { unmount: () => void }[] = []
afterEach(() => mounts.splice(0).forEach((mounted) => mounted.unmount()))

async function trigger(as: string) {
  const view = mount(
    popover,
    {},
    `<form><trigger as="${as}">Share</trigger><content>Send a link.</content></form>`
  )
  mounts.push(view)
  await view.settle()
  return document.querySelector<HTMLElement>('[data-slot="popover-trigger"]')!
}

test("a trigger bound to a link has no type", async () => {
  const link = await trigger("a")
  expect(link.hasAttribute("type")).toBe(false)
})

test("a trigger bound to a button or a custom element keeps its type, so it doesn't submit the form", async () => {
  const button = await trigger("button")
  expect(button.getAttribute("type")).toBe("button")
  let submitted = false
  button.closest("form")!.addEventListener("submit", (event) => {
    submitted = true
    event.preventDefault()
  })
  button.click()
  expect(submitted).toBe(false)
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  const custom = await trigger("md-filled-button")
  expect(custom.getAttribute("type")).toBe("button")
})

test("a trigger swapped from a link to a button in a form gets its type back, so it doesn't submit", () => {
  const instance = popover({ id: "p" })
  const part = instance.part("trigger")
  const form = document.createElement("form")
  document.body.append(form)
  const link = document.createElement("a")
  form.append(link)
  applyAttrs(link, attrs(part))
  // A framework renders the elements and binds them, as React or Vue does.
  const framework = { by: "framework", attaches: "all" } as const
  const unbindLink = bind(part, link, framework)
  expect(link.hasAttribute("type")).toBe(false)
  // A framework renders the new element while the part still holds the link.
  const button = document.createElement("button")
  applyAttrs(button, attrs(part))
  link.replaceWith(button)
  unbindLink()
  const unbindButton = bind(part, button, framework)
  expect(button.getAttribute("type")).toBe("button")
  let submitted = false
  form.addEventListener("submit", (event) => {
    submitted = true
    event.preventDefault()
  })
  button.click()
  expect(submitted).toBe(false)
  unbindButton()
  form.remove()
})

test("a button bound to a custom element or an input keeps its type, and one bound to a link or a div drops it", async () => {
  for (const [as, type] of [
    ["md-filled-button", "button"],
    ["input", "button"],
    ["a", null],
    ["div", null],
  ] as const) {
    const view = mount(button, {}, `<form><root as="${as}">Save</root></form>`)
    mounts.push(view)
    await view.settle()
    const el = document.querySelector<HTMLElement>('[data-slot="button"]')!
    expect(el.getAttribute("type")).toBe(type)
    mounts.splice(0).forEach((mounted) => mounted.unmount())
  }
})
