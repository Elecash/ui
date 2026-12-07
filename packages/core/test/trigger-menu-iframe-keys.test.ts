// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { triggerMenu } from "../src/components/trigger-menu/trigger-menu"
import { release } from "../src/foundation/kernel/keep"
import { fakeEditor } from "./fake-editor"
import { kept } from "./kept"

afterEach(() => document.body.replaceChildren())

function frameField() {
  const frame = document.body.appendChild(document.createElement("iframe"))
  const doc = frame.contentDocument!
  return doc.body.appendChild(doc.createElement("textarea"))
}

function open(editor: ReturnType<typeof fakeEditor>) {
  const onSelect = vi.fn()
  const instance = kept(
    triggerMenu({
      id: "menu",
      triggers: [{ char: "@", items: [{ value: "ada", label: "Ada" }] }],
      editor,
      onSelect,
    })
  )
  return { instance, onSelect }
}

function enter(field: HTMLElement) {
  const view = field.ownerDocument.defaultView as Window & typeof globalThis
  field.dispatchEvent(
    new view.KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    })
  )
}

test("in an iframe, Enter in the editor chooses the highlighted item", () => {
  const field = frameField()
  const editor = Object.assign(fakeEditor(), { element: field })
  const { instance, onSelect } = open(editor)
  editor.type("@")
  expect((instance.get() as { open: boolean }).open).toBe(true)
  enter(field)
  expect(onSelect).toHaveBeenCalledWith("ada", expect.anything())
  expect(editor.text).toBe("@Ada ")
  release(instance)
})

test("an editor whose element arrives in an iframe after the menu connects sends its keys from there", () => {
  const editor = fakeEditor()
  const { instance, onSelect } = open(editor)
  const field = frameField()
  Object.assign(editor, { element: field })
  editor.type("@")
  enter(field)
  expect(onSelect).toHaveBeenCalledWith("ada", expect.anything())
  release(instance)
})

test("an editor whose element moves into an iframe sends its keys from there", () => {
  const editor = fakeEditor()
  Object.assign(editor, {
    element: document.body.appendChild(document.createElement("textarea")),
  })
  const { instance, onSelect } = open(editor)
  const field = frameField()
  Object.assign(editor, { element: field })
  editor.type("@")
  enter(field)
  expect(onSelect).toHaveBeenCalledWith("ada", expect.anything())
  release(instance)
})
