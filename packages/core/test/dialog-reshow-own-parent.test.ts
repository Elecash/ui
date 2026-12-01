// @vitest-environment jsdom
import { expect, test } from "vitest"
import { drawer } from "../src/components/drawer/drawer"
import { bind } from "../src/foundation/kernel/part"

Element.prototype.getAnimations ??= () => []
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never

test("a controlled open delivered while the content shows doesn't make the drawer its own parent", () => {
  let options = { id: "d", open: false }
  const instance = drawer(options)
  instance.follow(() => options)
  const trigger = document.body.appendChild(document.createElement("button"))
  bind(instance.part("trigger"), trigger)
  options = { id: "d", open: true }
  const content = document.body.appendChild(document.createElement("div"))
  expect(() => bind(instance.part("content"), content)).not.toThrow()
  expect(instance.get().stack).toBe(0)
  expect(instance.get().nested).toBe(false)
  expect(instance.get().open).toBe(true)
  instance.destroy()
})
