// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Input } from "../src/input"
import { PasswordInput, PasswordInputControl } from "../src/password-input"
import { Textarea } from "../src/textarea"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

type SelectHandler = (
  event: React.SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>
) => void

test.each([
  ["an Input", (onSelect: SelectHandler) => <Input onSelect={onSelect} />],
  ["a Textarea", (onSelect: SelectHandler) => <Textarea onSelect={onSelect} />],
  [
    "a PasswordInputControl",
    (onSelect: SelectHandler) => (
      <PasswordInput>
        <PasswordInputControl onSelect={onSelect} />
      </PasswordInput>
    ),
  ],
])("%s calls onSelect with the selected range", async (_name, field) => {
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  const ranges: [number | null, number | null][] = []
  await React.act(async () =>
    root!.render(
      field((event) =>
        ranges.push([
          event.currentTarget.selectionStart,
          event.currentTarget.selectionEnd,
        ])
      )
    )
  )
  const element = container.querySelector<
    HTMLInputElement | HTMLTextAreaElement
  >("input, textarea")!
  await React.act(async () => {
    element.focus()
    element.value = "secret"
    element.setSelectionRange(1, 4)
    element.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }))
  })
  expect(ranges).toEqual([[1, 4]])
})
