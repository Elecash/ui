// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { toastRegion } from "../src/components/toast/toast"
import { createToaster } from "../src/components/toast/toaster"
import {
  bindPersistentLayer,
  pushLayer,
} from "../src/foundation/platform/layers"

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
// Every element hidden, which `showAgain` does before showing it again.
const hidden: HTMLElement[] = []
HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
  hidden.push(this)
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
  hidden.length = 0
  document.body.replaceChildren()
})

const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

function mountRegion(toaster = createToaster()) {
  const region = toastRegion({ id: "r", toaster })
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

function popup() {
  const el = floatingWindow()
  const pop = pushLayer({
    el,
    contains: (target) => el.contains(target),
    active: () => true,
    modal: false,
  })
  cleanups.push(pop)
  return Object.assign(el, {
    pop,
    close: () => {
      el.hidePopover()
      pop()
    },
  })
}

test("the toast region stays above a persistent window shown after it", async () => {
  const toaster = createToaster()
  const region = mountRegion(toaster)
  toaster("Saved")
  const win = floatingWindow()
  win.showPopover()
  cleanups.push(bindPersistentLayer(win))
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})

test("the toast region stays above a persistent window bound, then shown", async () => {
  const toaster = createToaster()
  const region = mountRegion(toaster)
  toaster("Saved")
  const win = floatingWindow()
  cleanups.push(bindPersistentLayer(win))
  win.showPopover()
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})

test("an empty toast region stays where it is when a popup opens", async () => {
  const region = mountRegion()
  await settle()
  const opened = popup()
  opened.showPopover()
  await settle()
  expect(topLayer.at(-1)).toBe(opened)
  expect(hidden).not.toContain(region)
})

test("a toast that arrives after the popup closed leaves the region where it is", async () => {
  const toaster = createToaster()
  const region = mountRegion(toaster)
  const opened = popup()
  opened.showPopover()
  await settle()
  opened.close()
  await settle()
  toaster("Saved")
  await settle()
  expect(hidden).not.toContain(region)
})

test("a toast that arrives while a popup is open raises the region above it", async () => {
  const toaster = createToaster()
  const region = mountRegion(toaster)
  const opened = popup()
  opened.showPopover()
  await settle()
  toaster("Saved")
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})

test("a toast that arrives while a popup animates out raises the region above it", async () => {
  const toaster = createToaster()
  const region = mountRegion(toaster)
  const opened = popup()
  opened.showPopover()
  await settle()
  opened.pop()
  toaster("Saved")
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})

test("an empty toast region goes above a persistent window shown after it once a toast arrives", async () => {
  const toaster = createToaster()
  const region = mountRegion(toaster)
  const win = floatingWindow()
  win.showPopover()
  cleanups.push(bindPersistentLayer(win))
  await settle()
  toaster("Saved")
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})

test("a region showing toasts goes above a popup that opens", async () => {
  const toaster = createToaster()
  const region = mountRegion(toaster)
  toaster("Saved")
  await settle()
  popup().showPopover()
  await settle()
  expect(topLayer.at(-1)).toBe(region)
})
