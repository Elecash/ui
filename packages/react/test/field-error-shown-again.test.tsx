// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Field, FieldControl, FieldError, FieldLabel } from "../src/field"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

function CodeField({ error }: { error: string }) {
  return (
    <Field invalid>
      <FieldLabel>Code</FieldLabel>
      <FieldControl />
      <FieldError match>{error}</FieldError>
    </Field>
  )
}

function Code({ mode, error }: { mode: "visible" | "hidden"; error: string }) {
  return (
    <React.Activity mode={mode}>
      <CodeField error={error} />
    </React.Activity>
  )
}

const settle = () =>
  React.act(() => new Promise((resolve) => setTimeout(resolve, 200)))

const announced = () =>
  document.querySelector('[role="status"]')?.textContent ?? ""

async function show(props: React.ComponentProps<typeof Code>) {
  root ??= createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () => root!.render(<Code {...props} />))
  await settle()
}

test("an error from the first render isn't announced under StrictMode", async () => {
  // act() runs StrictMode's second mount before a task passes, where a browser
  // runs it after, once the field's first mute has ended.
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
  try {
    root = createRoot(document.body.appendChild(document.createElement("div")))
    root.render(
      <React.StrictMode>
        <CodeField error="Enter the code." />
      </React.StrictMode>
    )
    await new Promise((resolve) => setTimeout(resolve, 300))
  } finally {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  }
  expect(document.querySelector('[data-slot="field-error"]')?.textContent).toBe(
    "Enter the code."
  )
  expect(announced()).toBe("")
})

test("an error that was showing isn't announced when <Activity> shows it again, a new one is", async () => {
  await show({ mode: "visible", error: "Enter the code." })
  await show({ mode: "hidden", error: "Enter the code." })
  await show({ mode: "visible", error: "Enter the code." })
  expect(announced()).toBe("")

  await show({ mode: "visible", error: "That code has expired." })
  expect(announced()).toBe("That code has expired.")
})
