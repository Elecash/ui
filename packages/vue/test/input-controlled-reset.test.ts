// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createApp, defineComponent, h, nextTick, ref, type App } from "vue"
import { Input } from "../src/input"

let app: App | undefined
afterEach(() => {
  app?.unmount()
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await nextTick()
    await Promise.resolve()
  }
}

test("a v-model input given a default goes back to it on a form reset, without a warning", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const name = ref("Grace")
  app = createApp(
    defineComponent({
      setup: () => () =>
        h("form", null, [
          h(Input, {
            "aria-label": "Name",
            modelValue: name.value,
            "onUpdate:modelValue": (next: string) => (name.value = next),
            defaultValue: "Ada",
          }),
        ]),
    })
  )
  const host = document.body.appendChild(document.createElement("div"))
  app.mount(host)
  await settle()
  const input = host.querySelector("input")!
  expect(input.value).toBe("Grace")
  input.form!.reset()
  // Core waits for the browser to restore the form first.
  await new Promise((resolve) => setTimeout(resolve))
  await settle()
  expect(name.value).toBe("Ada")
  expect(input.value).toBe("Ada")
  expect(
    warn.mock.calls.some((call) => String(call[0]).includes("Pass one"))
  ).toBe(false)
})
