// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { toastRegion } from "../src/components/toast/toast"
import { createToaster } from "../src/components/toast/toaster"
import { bindPersistentLayer } from "../src/foundation/platform/layers"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver
Element.prototype.getAnimations ??= () => []

// jsdom has no top layer: a list stands in for it, in the order shown.
const topLayer: HTMLElement[] = []
const toggle = (el: HTMLElement, newState: string) =>
  setTimeout(() =>
    el.dispatchEvent(Object.assign(new Event("toggle"), { newState }))
  )
HTMLElement.prototype.showPopover = function (this: HTMLElement) {
  topLayer.push(this)
  toggle(this, "open")
}
HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
  topLayer.splice(topLayer.indexOf(this), 1)
  toggle(this, "closed")
}
const { matches } = Element.prototype
Element.prototype.matches = function (this: HTMLElement, selector: string) {
  return selector === ":popover-open"
    ? topLayer.includes(this)
    : matches.call(this, selector)
} as typeof matches

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  topLayer.length = 0
  document.body.replaceChildren()
})

const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

function mountRegion() {
  const region = toastRegion({ id: "r", toaster: createToaster() })
  const el = document.body.appendChild(document.createElement("section"))
  const unbind = region.api.internal.bindRegion(el)
  cleanups.push(unbind, () => region.destroy())
  return el
}

function floatingWindow() {
  const el = document.body.appendChild(document.createElement("div"))
  el.setAttribute("popover", "manual")
  return el
}

test("the toast region stays above a persistent window shown after it", async () => {
  const region = mountRegion()
  const win = floatingWindow()
  win.showPopover()
  cleanups.push(bindPersistentLayer(win))
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})

test("the toast region stays above a persistent window bound, then shown", async () => {
  const region = mountRegion()
  const win = floatingWindow()
  cleanups.push(bindPersistentLayer(win))
  win.showPopover()
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})
