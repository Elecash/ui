// @vitest-environment jsdom
// The first write to an element takes a shorter path. It keeps what the
// element's author gave it, and remembers what it wrote for the writes after.
import { expect, test } from "vitest"
import { checkedAttrs, openAttrs } from "../src/foundation/kernel/attrs"
import { applyAttrs, releaseAttrs } from "../src/foundation/kernel/live"
import { applyRenderAttrs } from "../src/foundation/kernel/render-attrs"

const element = (html: string) => {
  document.body.innerHTML = html
  return document.body.firstElementChild as HTMLElement
}

test("a first write keeps an author's name over the part's and a made label", () => {
  const el = element(
    `<div aria-label="Close dialog" aria-labelledby="ui-sdk-old-label"></div>`
  )
  applyAttrs(el, {
    role: "button",
    "aria-label": "Close",
    "aria-labelledby": "ui-sdk-new-label",
  })
  expect(el.getAttribute("aria-label")).toBe("Close dialog")
  expect(el.hasAttribute("aria-labelledby")).toBe(false)
  expect(el.getAttribute("role")).toBe("button")
})

test("a first write replaces a made label when the author gives no name", () => {
  const el = element(`<div aria-labelledby="ui-sdk-old-label"></div>`)
  applyAttrs(el, { "aria-labelledby": "ui-sdk-new-label" })
  expect(el.getAttribute("aria-labelledby")).toBe("ui-sdk-new-label")
})

test("a made label gives way to an aria-label the author adds later", () => {
  const el = element(`<div></div>`)
  applyAttrs(el, { "aria-labelledby": "ui-sdk-progress-label" })
  expect(el.getAttribute("aria-labelledby")).toBe("ui-sdk-progress-label")
  el.setAttribute("aria-label", "Uploading photos")
  applyAttrs(el, { "aria-labelledby": "ui-sdk-progress-label" })
  expect(el.hasAttribute("aria-labelledby")).toBe(false)
  el.removeAttribute("aria-label")
  applyAttrs(el, { "aria-labelledby": "ui-sdk-progress-label" })
  expect(el.getAttribute("aria-labelledby")).toBe("ui-sdk-progress-label")
})

test("an author's own label reference stays beside their aria-label", () => {
  const el = element(`<div aria-label="Storage"></div>`)
  applyAttrs(el, { "aria-labelledby": "usage-heading" })
  expect(el.getAttribute("aria-labelledby")).toBe("usage-heading")
})

test("a first write fills a text field's value, not only its attribute", () => {
  const el = element(`<input />`) as HTMLInputElement
  applyAttrs(el, { value: "Tokyo" })
  expect(el.value).toBe("Tokyo")
  expect(el.getAttribute("value")).toBe("Tokyo")
})

test("what a first write wrote, styles included, goes when a later write drops it", () => {
  const el = element(`<div></div>`)
  applyAttrs(el, { role: "slider", hidden: "", style: "left: 10%; width: 4px" })
  expect(el.style.left).toBe("10%")
  applyAttrs(el, { role: "slider", style: "left: 20%" })
  expect(el.hasAttribute("hidden")).toBe(false)
  expect(el.style.left).toBe("20%")
  expect(el.style.width).toBe("")
})

test("letting go after a first write puts back the author's value it wrote over", () => {
  const el = element(`<div title="Author"></div>`)
  applyAttrs(el, { role: "note", tabindex: "-1" })
  el.setAttribute("tabindex", "0")
  releaseAttrs(el, "render")
  expect(el.getAttribute("title")).toBe("Author")
  expect(el.getAttribute("tabindex")).toBe("0")
  expect(el.hasAttribute("role")).toBe(false)
})

test("a first write takes off the other half of a state it writes, like server HTML's data-checked on an item that starts unchecked", () => {
  const item = element(`<div data-checked="" data-open=""></div>`)
  applyRenderAttrs(item, { ...checkedAttrs(false), ...openAttrs(false) })
  expect(item.outerHTML).toBe(`<div data-unchecked="" data-closed=""></div>`)
  const shared = element(`<div data-unchecked=""></div>`)
  applyRenderAttrs(shared, { role: "radio" }, "other")
  applyRenderAttrs(shared, checkedAttrs(true))
  expect(shared.outerHTML).toBe(`<div role="radio" data-checked=""></div>`)
})

test("letting go puts back the other half a first write took off", () => {
  const panel = element(`<div data-closed=""></div>`)
  applyRenderAttrs(panel, openAttrs(true))
  expect(panel.outerHTML).toBe(`<div data-open=""></div>`)
  releaseAttrs(panel, "render")
  expect(panel.outerHTML).toBe(`<div data-closed=""></div>`)
})

test("a first write keeps a state another part on the element wrote, like an open popover trigger that's also a tooltip trigger", () => {
  const trigger = element(`<button></button>`)
  applyRenderAttrs(trigger, openAttrs(true), "popover")
  applyRenderAttrs(trigger, openAttrs(false), "tooltip")
  expect(trigger.hasAttribute("data-open")).toBe(true)
  expect(trigger.hasAttribute("data-closed")).toBe(true)
  applyRenderAttrs(trigger, openAttrs(false), "popover")
  expect(trigger.hasAttribute("data-open")).toBe(false)
  expect(trigger.hasAttribute("data-closed")).toBe(true)
})

test("a first write keeps a data attribute that isn't the other half of a state, like a star's data-partial or an author's data-disabled", () => {
  const star = element(
    `<div data-checked="" data-partial="" data-disabled=""></div>`
  )
  applyRenderAttrs(star, {
    "data-filled": "",
    "data-partial": undefined,
    "data-checked": undefined,
    "data-disabled": undefined,
  })
  expect(star.outerHTML).toBe(
    `<div data-checked="" data-partial="" data-disabled="" data-filled=""></div>`
  )
  const bar = element(`<div data-checked=""></div>`)
  applyRenderAttrs(bar, {
    "data-indeterminate": "",
    "data-complete": undefined,
  })
  expect(bar.outerHTML).toBe(
    `<div data-checked="" data-indeterminate=""></div>`
  )
})

test("live attributes never take off an author's attribute", () => {
  const root = element(`<div data-closed="" data-paused=""></div>`)
  applyAttrs(root, { ...openAttrs(true), "data-paused": undefined }, "live:1")
  expect(root.hasAttribute("data-closed")).toBe(true)
  expect(root.hasAttribute("data-paused")).toBe(true)
  applyAttrs(root, {}, "live:1")
  expect(root.outerHTML).toBe(`<div data-closed="" data-paused=""></div>`)
})

test("a blank aria-label leaves a made label naming the element", () => {
  const el = element(`<div aria-label=" "></div>`)
  applyAttrs(el, { "aria-labelledby": "ui-sdk-progress-label" })
  expect(el.getAttribute("aria-labelledby")).toBe("ui-sdk-progress-label")
})
