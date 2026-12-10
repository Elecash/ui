// @vitest-environment jsdom
import { expect, test } from "vitest"
import { bindFindable } from "../src/foundation/motion/panel"

test("a findable panel hidden and shown again before its framework renders shows", () => {
  const el = document.createElement("div")
  let shown = true
  const found = bindFindable(el, {
    shown: () => shown,
    findable: () => true,
    reveal: () => {},
  })
  shown = false
  found.check()
  expect(el.getAttribute("hidden")).toBe("until-found")
  shown = true
  found.check()
  expect(el.hasAttribute("hidden")).toBe(false)
  found()
})
