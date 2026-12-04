// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteList,
} from "../src/autocomplete"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
Element.prototype.scrollIntoView ??= () => {}
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const settle = () =>
  React.act(() => new Promise((resolve) => setTimeout(resolve, 20)))

const products = ["Coca-Cola 2 L", "Coca-Cola Zero 2 L", "Fanta Orange 2 L"]

test("a sheet's first open in StrictMode shows the suggestions that match the field's text", async () => {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root!.render(
      <React.StrictMode>
        <Autocomplete defaultValue="Coca-Cola" presentation="sheet">
          <AutocompleteInput aria-label="Product" />
          <AutocompleteContent>
            <AutocompleteList>
              {products.map((product) => (
                <AutocompleteItem key={product} value={product}>
                  <AutocompleteItemText>{product}</AutocompleteItemText>
                </AutocompleteItem>
              ))}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>
      </React.StrictMode>
    )
  )
  const input = document.querySelector<HTMLElement>(
    '[data-slot="autocomplete-input"]'
  )!
  input.focus()
  await React.act(async () => {
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })
    )
  })
  await settle()
  const shown = [
    ...document.querySelectorAll('[data-slot="autocomplete-item"]'),
  ].filter((item) => !item.hasAttribute("hidden"))
  expect(shown.map((item) => item.textContent)).toEqual([
    "Coca-Cola 2 L",
    "Coca-Cola Zero 2 L",
  ])
})
