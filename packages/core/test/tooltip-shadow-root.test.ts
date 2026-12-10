// @vitest-environment jsdom
import { expect, test } from "vitest"
import { tooltip } from "../src/components/tooltip/tooltip"
import { bind } from "../src/foundation/kernel/part"

test("keyboard focus on a trigger inside a shadow root opens its tooltip", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  const shadow = host.attachShadow({ mode: "open" })
  const trigger = shadow.appendChild(
    Object.assign(document.createElement("button"), { textContent: "Copy" })
  )
  const content = shadow.appendChild(
    Object.assign(document.createElement("div"), { textContent: "Copy" })
  )
  const instance = tooltip({ id: "t" })
  const unbind = [
    bind(instance.part("trigger", { id: "a" }), trigger),
    bind(instance.part("content"), content),
  ]
  await new Promise((done) => setTimeout(done))
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Tab", bubbles: true })
  )
  trigger.focus()
  expect(instance.api.isOpen()).toBe(true)
  unbind.forEach((cleanup) => cleanup())
  instance.destroy()
  host.remove()
})
