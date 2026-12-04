// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
} from "../src/autocomplete"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
Element.prototype.scrollIntoView ??= () => {}
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

const settle = () =>
  React.act(() => new Promise((resolve) => setTimeout(resolve, 20)))

test("a tap on a suggestion chooses it when the field loses focus before its click", async () => {
  // jsdom says the page has no focus while a field blurs to nothing.
  vi.spyOn(document, "hasFocus").mockReturnValue(true)
  const onValueChange = vi.fn()
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root!.render(
      <Autocomplete
        items={["Apple", "Banana"]}
        defaultOpen
        onValueChange={onValueChange}
      >
        <AutocompleteInput aria-label="Fruit" />
        <AutocompleteContent />
      </Autocomplete>
    )
  )
  await settle()
  const input = document.querySelector<HTMLElement>(
    '[data-slot="autocomplete-input"]'
  )!
  input.focus()
  const apple = [
    ...document.querySelectorAll('[data-slot="autocomplete-item"]'),
  ].find((item) => item.textContent === "Apple")!
  await React.act(async () => {
    apple.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        cancelable: true,
        pointerType: "touch",
      })
    )
    input.blur()
  })
  await settle()
  await React.act(async () => {
    apple.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
  })
  expect(onValueChange).toHaveBeenCalledWith(
    "Apple",
    expect.objectContaining({ reason: "item-press" })
  )
})
