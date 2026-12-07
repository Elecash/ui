import { expect, test } from "vitest"
import { attrs, present } from "../src/foundation/kernel/part"
import { menu } from "./menu-parts"

test("menu arrow: hidden from assistive technology, and not an item", () => {
  const arrow = attrs(menu({ id: "m" }).part("arrow"))
  expect(arrow["data-slot"]).toBe("menu-arrow")
  expect(arrow["aria-hidden"]).toBe("true")
  expect(arrow.role).toBeUndefined()
  expect(arrow.tabindex).toBeUndefined()
})

test("menu arrow: marks whether the menu is open", () => {
  const instance = menu({ id: "m" })
  const arrow = instance.part("arrow")
  expect(attrs(arrow)["data-closed"]).toBe("")
  instance.api.open()
  expect(attrs(arrow)["data-open"]).toBe("")
  expect(attrs(arrow)["data-closed"]).toBeUndefined()
})

test("menu arrow: not rendered in a sheet, which points at nothing", () => {
  const popover = menu({ id: "p" })
  popover.api.open()
  expect(present(popover.part("arrow"))).toBe(true)
  const sheet = menu({ id: "s", presentation: "sheet" })
  sheet.api.open()
  expect(present(sheet.part("arrow"))).toBe(false)
})
