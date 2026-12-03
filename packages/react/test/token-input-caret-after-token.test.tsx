// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"
import {
  createTokenInputController,
  fromText,
  TokenInput,
  TokenInputEditor,
} from "../src/token-input"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

test("a caret right after a final token sits after the anchor that follows it", () => {
  const controller = createTokenInputController()
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() =>
    root.render(
      <TokenInput
        controller={controller}
        defaultValue={fromText("Hi [@a.ts](file:a.ts)")}
      >
        <TokenInputEditor aria-label="Prompt" />
      </TokenInput>
    )
  )
  act(() => controller.focus({ at: "end" }))
  const selection = document.getSelection()!
  const host = document.querySelector("[data-slot='token-input-host']")!
  expect(selection.anchorNode).toBe(host.nextSibling)
  expect(selection.anchorOffset).toBe(1)
  act(() => root.unmount())
})
