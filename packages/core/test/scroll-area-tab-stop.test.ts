// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { scrollArea } from "../src/components/scroll-area/scroll-area"
import { mount } from "../src/testing/mount"

afterEach(() => document.body.replaceChildren())

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

test("a viewport that doesn't scroll leaves the tab order, so a browser can't make it a stop", () => {
  const view = mount(
    scrollArea,
    {},
    `<div><viewport aria-label="Log"><p>Line</p></viewport></div>`
  )
  expect(view.part("viewport")!.getAttribute("tabindex")).toBe("-1")
  view.unmount()
})
