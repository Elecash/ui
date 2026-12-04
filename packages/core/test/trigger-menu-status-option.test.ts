import { expect, test } from "vitest"
import {
  triggerMenu,
  type TriggerMenuOptions,
} from "../src/components/trigger-menu/trigger-menu"
import { fakeEditor } from "./fake-editor"
import { kept } from "./kept"

function loading() {
  const editor = fakeEditor()
  const options: TriggerMenuOptions & { id: string } = {
    id: "menu",
    editor,
    triggers: [{ char: "@", items: ["Ada", "Alan"] }],
    status: "loading",
  }
  const instance = kept(triggerMenu(options))
  editor.type("@z")
  return { instance, options, editor }
}

test("a menu loading with nothing matching closes once the status option is idle", () => {
  const { instance, options } = loading()
  expect(instance.get().open).toBe(true)
  instance.setOptions({ ...options, status: "idle" })
  expect(instance.get().open).toBe(false)
})

test("a menu with nothing matching opens once the status option is loading", () => {
  const { instance, options, editor } = loading()
  instance.setOptions({ ...options, status: "idle" })
  editor.type("x")
  expect(instance.get().open).toBe(false)
  instance.setOptions({ ...options, status: "loading" })
  expect(instance.get().open).toBe(true)
})
