// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, expect, test } from "vitest"
import { Field, FieldDescription, FieldError } from "../src/field"
import { Input } from "../src/input"
import { NumberInput, NumberInputControl } from "../src/number-input"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const describedBy = (el: Element) =>
  (el.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean)

const app = (
  <Field invalid>
    <NumberInput>
      <NumberInputControl aria-label="Price" render={<Input />} />
    </NumberInput>
    <FieldDescription>Whole dollars.</FieldDescription>
    <FieldError match>Enter a price.</FieldError>
  </Field>
)

test("a control rendered as an Input names each of the field's ids once", async () => {
  const server = document.createElement("div")
  server.innerHTML = renderToString(app)
  const serverIds = describedBy(server.querySelector("input")!)
  expect(serverIds.length).toBe(2)
  expect(new Set(serverIds).size).toBe(2)

  const container = document.body.appendChild(document.createElement("div"))
  await React.act(async () => {
    root = createRoot(container)
    root.render(app)
  })
  await React.act(() => new Promise((resolve) => setTimeout(resolve, 20)))
  const ids = describedBy(container.querySelector("input")!)
  expect(ids.length).toBeGreaterThan(0)
  expect(new Set(ids).size).toBe(ids.length)
})
