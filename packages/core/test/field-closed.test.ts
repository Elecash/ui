// @vitest-environment jsdom
import { expect, test } from "vitest"
import { closeToFields, fieldOf } from "../src/foundation/forms/field-root"

test("a field doesn't reach the controls inside an element closed to it, but those it lets through", () => {
  document.body.innerHTML = `<div data-slot="field"><div id="popup"><input id="search" /><input id="moved" /></div></div>`
  const field = document.querySelector('[data-slot="field"]')!
  const popup = document.getElementById("popup")!
  const search = document.getElementById("search")!
  const moved = document.getElementById("moved")!
  const release = closeToFields(popup, (control) => control === moved)
  const releaseAgain = closeToFields(popup)
  expect(fieldOf(search)).toBe(null)
  expect(fieldOf(moved)).toBe(field)
  release()
  expect(fieldOf(moved)).toBe(null)
  releaseAgain()
  expect(fieldOf(search)).toBe(field)
})
