// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vitest"
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "../src/collapsible"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []

test("a clicked trigger that isn't focused takes focus without a focus ring", () => {
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() =>
    root.render(
      <Collapsible>
        <CollapsibleTrigger>Details</CollapsibleTrigger>
        <CollapsiblePanel>More</CollapsiblePanel>
      </Collapsible>
    )
  )
  const trigger = document.querySelector("button")!
  const focus = vi.spyOn(trigger, "focus")
  act(() => trigger.click())
  expect(focus).toHaveBeenCalledWith({
    preventScroll: true,
    focusVisible: false,
  })
  act(() => root.unmount())
})
