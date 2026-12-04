// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import {
  Combobox,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "../src/combobox"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
]

test("with items, a list placed without a content part is the only list", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root!.render(
      <Combobox items={fruits}>
        <ComboboxInput aria-label="Fruit" />
        <ComboboxList>
          {(state) =>
            (state.items as typeof fruits).map((item) => (
              <ComboboxItem
                key={item.value}
                value={item.value}
                label={item.label}
              >
                {item.label}
              </ComboboxItem>
            ))
          }
        </ComboboxList>
      </Combobox>
    )
  )
  const input = document.querySelector("input")!
  await React.act(async () => {
    input.focus()
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )!.set!.call(input, "a")
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
  expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(1)
  expect(document.querySelectorAll('[role="option"]')).toHaveLength(2)
  expect(warn).not.toHaveBeenCalled()
})
