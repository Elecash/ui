// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"
import { TokenInput, TokenInputEditor } from "../src/token-input"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuList,
} from "../src/trigger-menu"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
Range.prototype.getBoundingClientRect ??= () => new DOMRect()
Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList

function type(editor: HTMLElement, text: string) {
  for (const char of text) {
    act(() => {
      const init = { inputType: "insertText", data: char, bubbles: true }
      if (
        !editor.dispatchEvent(
          new InputEvent("beforeinput", { ...init, cancelable: true })
        )
      ) {
        return
      }
      const selection = document.getSelection()!
      const range = selection.getRangeAt(0)
      const node =
        range.startContainer.nodeType === Node.TEXT_NODE
          ? (range.startContainer as Text)
          : editor.appendChild(document.createTextNode(""))
      const offset =
        node === range.startContainer ? range.startOffset : node.length
      node.insertData(offset, char)
      selection.collapse(node, offset + 1)
      editor.dispatchEvent(new InputEvent("input", init))
    })
  }
}

const press = (editor: HTMLElement, init: KeyboardEventInit) =>
  act(
    () =>
      void editor.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          ...init,
        })
      )
  )

test("with mod+enter, Control+Enter waits while a trigger menu is open", () => {
  const submitted: unknown[] = []
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() =>
    root.render(
      <TokenInput
        submitShortcut="mod+enter"
        onSubmit={(value) => submitted.push(value)}
      >
        <TokenInputEditor aria-label="Message" />
        <TriggerMenu
          triggers={[{ char: "@", type: "mention", items: ["Ada", "Alan"] }]}
        >
          <TriggerMenuContent>
            <TriggerMenuList />
          </TriggerMenuContent>
        </TriggerMenu>
      </TokenInput>
    )
  )
  const editor = document.querySelector<HTMLElement>("[role='textbox']")!
  act(() => editor.focus())
  document.getSelection()!.collapse(editor, editor.childNodes.length)
  type(editor, "Hi @a")
  expect(
    document
      .querySelector("[data-slot='trigger-menu-content']")!
      .hasAttribute("data-open")
  ).toBe(true)
  press(editor, { key: "Enter", ctrlKey: true })
  expect(submitted).toEqual([])
  press(editor, { key: "Escape" })
  press(editor, { key: "Enter", ctrlKey: true })
  expect(submitted).toHaveLength(1)
  act(() => root.unmount())
  document.body.replaceChildren()
})
