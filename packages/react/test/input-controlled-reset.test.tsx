// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { Input } from "../src/input"
import { PasswordInput, PasswordInputControl } from "../src/password-input"
import { Textarea } from "../src/textarea"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root | undefined
afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const fields = {
  input: (props: Field) => <Input aria-label="Name" {...props} />,
  textarea: (props: Field) => <Textarea aria-label="Name" {...props} />,
  "password input": (props: Field) => (
    <PasswordInput {...props}>
      <PasswordInputControl aria-label="Name" />
    </PasswordInput>
  ),
}

type Field = {
  value: string
  defaultValue: string
  onValueChange: (value: string) => void
}

test.each(Object.entries(fields))(
  "a controlled %s given a default goes back to it on a form reset, without a warning",
  async (_, Field) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    function Form() {
      const [name, setName] = React.useState("Grace")
      return (
        <form>
          <Field value={name} defaultValue="Ada" onValueChange={setName} />
        </form>
      )
    }
    const container = document.body.appendChild(document.createElement("div"))
    root = createRoot(container)
    act(() =>
      root!.render(
        <React.StrictMode>
          <Form />
        </React.StrictMode>
      )
    )
    const field = container.querySelector<HTMLInputElement>("input, textarea")!
    expect(field.value).toBe("Grace")
    await act(async () => {
      field.form!.reset()
      // Core waits for the browser to restore the form first.
      await new Promise((resolve) => setTimeout(resolve))
    })
    expect(field.value).toBe("Ada")
    expect(error).not.toHaveBeenCalled()
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes("Pass one"))
    ).toBe(false)
  }
)
