// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { input } from "../src/components/input/input"
import { mount } from "../src/testing"

const mounts: { unmount: () => void }[] = []
afterEach(() => {
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

test("a controlled input given a default takes it back on a form reset, without a warning", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const changes: [string, string][] = []
  const view = mount(
    input,
    {
      value: "Grace",
      defaultValue: "Ada",
      onValueChange: (value, details) => changes.push([value, details.reason]),
    },
    `<form><root as="input"></root></form>`
  )
  mounts.push(view)
  await view.settle()
  const el = view.part("root") as HTMLInputElement
  // What a framework writes for the controlled value.
  el.value = "Grace"
  el.form!.reset()
  await view.settle()
  expect(changes).toEqual([["Ada", "reset"]])
  expect(
    warn.mock.calls.some((call) => String(call[0]).includes("Pass one"))
  ).toBe(false)
})
