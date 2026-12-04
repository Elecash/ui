import { flushSync, mount, unmount } from "svelte"
import { expect, test } from "vitest"
import { settle, type } from "../../core/src/testing/input"
import App from "./apps/combobox-own-list-app.svelte"

test("with items, a list placed without a content part is the only list", async () => {
  const target = document.body.appendChild(document.createElement("div"))
  const app = mount(App, { target })
  flushSync()
  target.querySelector("input")!.focus()
  await type(document, "a")
  await settle()
  flushSync()
  expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(1)
  expect(document.querySelectorAll('[role="option"]')).toHaveLength(2)
  unmount(app)
  target.remove()
})
