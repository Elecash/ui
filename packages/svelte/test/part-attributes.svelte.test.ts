import { flushSync, mount, unmount } from "svelte"
import { afterEach, beforeEach, expect, test } from "vitest"
import App from "./apps/part-attributes-app.svelte"
import Outside from "./apps/part-attributes-outside-app.svelte"

let app: ReturnType<
  typeof mount<
    Record<string, never>,
    { api: { setSize: (next: string) => void } }
  >
>

beforeEach(() => {
  app = mount(App, { target: document.body })
  flushSync()
})

afterEach(() => {
  unmount(app)
  document.body.replaceChildren()
})

const outer = (slot: string) =>
  document.querySelector(`[data-slot="${slot}"]:not(#inner, #inner *)`)!

test("every part of the primitive gets the attributes of its slot, the root too", () => {
  expect(outer("tabs").getAttribute("class")).toBe("tabs")
  expect(outer("tabs-list").getAttribute("class")).toBe("tabs-list")
  expect(outer("tabs-panel").getAttribute("class")).toBe("tabs-panel")
})

test("the function gets the attributes a part was given, to merge them", () => {
  expect(outer("tabs-tab").getAttribute("class")).toBe("tabs-tab mine")
})

test("the parts of another primitive get their own, and the nearest call wins", () => {
  expect(document.querySelector('[data-slot="button"]')!.className).toBe(
    "outer-button"
  )
  expect(
    document.querySelector('#inner [data-slot="tabs-list"]')!.className
  ).toBe("inner")
})

test("a part updates when what the function reads changes", () => {
  const list = outer("tabs-list")
  expect(list.getAttribute("data-size")).toBe("sm")
  app.api.setSize("lg")
  flushSync()
  expect(outer("tabs-list")).toBe(list)
  expect(list.getAttribute("data-size")).toBe("lg")
})

test("a trigger outside its root takes what the root was given", async () => {
  unmount(app)
  document.body.replaceChildren()
  const outside = mount(Outside, { target: document.body })
  flushSync()
  await Promise.resolve()
  flushSync()
  expect(
    document.querySelector('[data-slot="popover-trigger"]')!.className
  ).toBe("theme-trigger mine")
  unmount(outside)
})
