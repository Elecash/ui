// @vitest-environment jsdom
import { expect, test } from "vitest"
import { findControl } from "../src/foundation/forms/control"

const root = (html: string) => {
  const el = document.createElement("div")
  el.innerHTML = html
  return el
}

test.each(["textarea", "select"])(
  "a hidden %s that only submits the value isn't the control a label names",
  (tag) => {
    const el = root(
      `<${tag} aria-hidden="true" tabindex="-1"></${tag}><button data-slot="combobox-trigger"></button>`
    )
    expect(findControl(el)).toBe(el.querySelector("button"))
  }
)

test("a visible textarea is still the control", () => {
  const el = root(`<textarea></textarea>`)
  expect(findControl(el)).toBe(el.querySelector("textarea"))
})
