// @vitest-environment jsdom
import {
  createPopup,
  definePrimitive,
  popupContent,
  popupState,
  popupTrigger,
} from "@ui-sdk/core"
import { dialogPreset } from "@ui-sdk/core/dialog"
import { afterEach, expect, test, vi } from "vitest"
import { createApp, defineComponent, h, type App } from "vue"
import { createParts } from "../src/primitive"

const sheet = definePrimitive({
  name: "sheet",
  options: { defaultOpen: "boolean" },
  state: (options: { defaultOpen?: boolean }) => popupState(options),
  api: (context) => createPopup(context, { preset: dialogPreset }),
  slots: (slot) => ({
    trigger: popupTrigger(slot),
    content: popupContent(slot),
  }),
})
const { Root, Trigger, Content } = createParts(sheet, {
  trigger: "button",
  content: "div",
})

let app: App | undefined
afterEach(() => {
  app?.unmount()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

test("a popup content part takes an element or a function for its focus targets", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const next = document.createElement("button")
  app = createApp(
    defineComponent({
      setup: () => () =>
        h(Root, null, () => [
          h(Trigger, null, () => "Share"),
          h(
            Content,
            { initialFocus: next, finalFocus: () => next, anchor: next },
            () => "Share this deal"
          ),
        ]),
    })
  )
  app.mount(document.body.appendChild(document.createElement("div")))
  expect(warn.mock.calls.flat().join(" ")).not.toContain("Invalid prop")
})
