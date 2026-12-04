import { render } from "@solidjs/web"
import { expect, test } from "vitest"
import { Combobox, ComboboxInput, ComboboxList } from "../src/combobox"

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
]

test("with items, a list placed without a content part is the only list", async () => {
  const root = document.body.appendChild(document.createElement("div"))
  const dispose = render(
    () => (
      <Combobox items={fruits} defaultOpen>
        <ComboboxInput aria-label="Fruit" />
        <ComboboxList />
      </Combobox>
    ),
    root
  )
  await new Promise((resolve) => setTimeout(resolve))
  expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(1)
  expect(document.querySelectorAll('[role="option"]')).toHaveLength(2)
  dispose()
  root.remove()
})
