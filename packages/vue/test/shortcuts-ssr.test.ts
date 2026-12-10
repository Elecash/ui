// @vitest-environment jsdom
import { renderToString } from "@vue/server-renderer"
import { expect, test, vi } from "vitest"
import { createApp, createSSRApp, defineComponent, h, nextTick } from "vue"
import { shortcuts, useShortcut } from "../src/shortcuts"

const press = () =>
  document.body.dispatchEvent(
    new KeyboardEvent("keydown", { key: "s", code: "KeyS", bubbles: true })
  )

test("a server render beside a DOM leaves no shortcut registered", async () => {
  const save = vi.fn()
  const Note = defineComponent(() => {
    useShortcut("s", save, { description: "Save" })
    return () => h("p", "note")
  })
  await renderToString(createSSRApp(Note))
  press()
  expect(save).not.toHaveBeenCalled()
  expect(shortcuts.list()).toEqual([])
})

test("a mounted component's shortcut runs until it unmounts", async () => {
  const save = vi.fn()
  const Note = defineComponent(() => {
    useShortcut("s", save)
    return () => h("p", "note")
  })
  const app = createApp(Note)
  app.mount(document.body.appendChild(document.createElement("div")))
  await nextTick()
  press()
  expect(save).toHaveBeenCalledTimes(1)
  app.unmount()
  press()
  expect(save).toHaveBeenCalledTimes(1)
})
