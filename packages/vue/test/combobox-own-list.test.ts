// @vitest-environment jsdom
import { expect, test } from "vitest"
import { createApp, h, nextTick } from "vue"
import { Combobox, ComboboxInput, ComboboxList } from "../src/combobox"

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
]

test("with items, a list placed without a content part is the only list", async () => {
  const root = document.body.appendChild(document.createElement("div"))
  const app = createApp({
    render: () =>
      h(Combobox, { items: fruits, defaultOpen: true }, () => [
        h(ComboboxInput, { "aria-label": "Fruit" }),
        h(ComboboxList),
      ]),
  })
  app.mount(root)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve))
  expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(1)
  expect(document.querySelectorAll('[role="option"]')).toHaveLength(2)
  app.unmount()
  root.remove()
})
