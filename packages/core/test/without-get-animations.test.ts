// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { collapsible } from "../src/components/collapsible/collapsible"
import { createToaster, toastRegion } from "../src/components/toast/toast"
import { animateEntering } from "../src/foundation/motion/presence"
import { animateIn, animateOut } from "../src/index"
import { bind } from "../src/renderer"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
})

test("an exit ends at once", () => {
  const el = document.body.appendChild(document.createElement("div"))
  const done = vi.fn()
  animateOut(el, done)
  expect(done).toHaveBeenCalledTimes(1)
  expect(el.hasAttribute("data-ending-style")).toBe(false)
})

test("an enter ends and drops its starting style", async () => {
  const el = document.body.appendChild(document.createElement("div"))
  const done = vi.fn()
  animateIn(el, done)
  await vi.waitFor(() => expect(done).toHaveBeenCalledTimes(1))
  expect(el.hasAttribute("data-starting-style")).toBe(false)
})

test("an element that enters as it mounts ends its enter without an error", async () => {
  const errors: unknown[] = []
  const report = (event: ErrorEvent) => {
    event.preventDefault()
    errors.push(event.error)
  }
  window.addEventListener("error", report)
  cleanups.push(() => window.removeEventListener("error", report))
  const el = document.body.appendChild(document.createElement("span"))
  const done = vi.fn()
  animateEntering(el, done)
  await vi.waitFor(() => expect(done).toHaveBeenCalledTimes(1))
  expect(errors).toEqual([])
})

test("a panel that mounts open skips its animations on the first frame", async () => {
  const errors: unknown[] = []
  const report = (event: ErrorEvent) => {
    event.preventDefault()
    errors.push(event.error)
  }
  window.addEventListener("error", report)
  cleanups.push(() => window.removeEventListener("error", report))
  const instance = collapsible({ id: "c", defaultOpen: true })
  const panel = document.body.appendChild(document.createElement("div"))
  cleanups.push(bind(instance.part("panel"), panel), () => instance.destroy())
  await new Promise((resolve) => requestAnimationFrame(resolve))
  expect(errors).toEqual([])
})

test("a toast binds without throwing", () => {
  const toaster = createToaster()
  const region = toastRegion({ id: "r", toaster })
  cleanups.push(region.api.internal.connect(), () => region.destroy())
  const id = toaster("Saved", { duration: Infinity })
  const el = document.body.appendChild(document.createElement("div"))
  expect(() =>
    cleanups.unshift(region.api.internal.bindToast(el, id))
  ).not.toThrow()
})
