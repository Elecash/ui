// @vitest-environment jsdom
import { beforeAll, expect, test } from "vitest"
import { defineComboboxElements } from "../src/combobox"

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))

beforeAll(() => {
  ;(
    Element.prototype as { getAnimations?: () => Animation[] }
  ).getAnimations ??= () => []
  ElementInternals.prototype.setFormValue ??= () => {}
  ElementInternals.prototype.setValidity ??= () => {}
  defineComboboxElements()
})

test("with items, a list placed without a content part is the only list", async () => {
  document.body.innerHTML = `
    <ui-combobox default-open>
      <ui-combobox-input><input aria-label="Fruit" /></ui-combobox-input>
      <ui-combobox-list></ui-combobox-list>
    </ui-combobox>`
  const combobox = document.querySelector("ui-combobox") as HTMLElement & {
    items: unknown
  }
  combobox.items = [
    { value: "apple", label: "Apple" },
    { value: "banana", label: "Banana" },
  ]
  await wait()
  expect(document.querySelectorAll("ui-combobox-list")).toHaveLength(1)
  expect(document.querySelectorAll("ui-combobox-item")).toHaveLength(2)
})
