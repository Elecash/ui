// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { checkbox } from "../src/components/checkbox/checkbox"
import { radioGroup } from "../src/components/radio/radio"
import { attrs, bind } from "../src/foundation/kernel/part"

afterEach(() => {
  document.body.replaceChildren()
})

function hiddenInput(
  part: Parameters<typeof bind>[0],
  form: HTMLElement = document.body
) {
  const input = form.appendChild(document.createElement("input"))
  for (const [name, value] of Object.entries(attrs(part))) {
    if (value !== undefined) {
      input.setAttribute(name, value)
    }
  }
  bind(part, input)
  return input
}

test("an invalid hidden input goes back next to the control, for the validation message, until it's written", () => {
  const options = { id: "c", required: true }
  const instance = checkbox(options)
  const input = hiddenInput(instance.part("input"))
  expect(input.style.inset).toBe("0px")
  input.dispatchEvent(new Event("invalid"))
  expect(input.style.inset).toBe("auto")
  instance.setOptions({ ...options, name: "terms" })
  expect(input.style.inset).toBe("auto")
  instance.api.toggle()
  expect(input.checked).toBe(true)
  expect(input.style.inset).toBe("0px")
})

test("an invalid radio's unchecked siblings are pinned again once one is checked", () => {
  const instance = radioGroup({ id: "r", name: "plan", required: true })
  const form = document.body.appendChild(document.createElement("form"))
  const inputs = ["free", "pro"].map((value) =>
    hiddenInput(instance.part("input", { value }), form)
  )
  for (const input of inputs) {
    input.dispatchEvent(new Event("invalid"))
    expect(input.style.inset).toBe("auto")
  }
  instance.api.setValue("pro")
  expect(inputs.map((input) => [input.checked, input.style.inset])).toEqual([
    [false, "0px"],
    [true, "0px"],
  ])
})
