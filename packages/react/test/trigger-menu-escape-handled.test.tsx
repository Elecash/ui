// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { keys, type } from "../../core/src/testing/input"
import {
  type TextEditorAdapter,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuInput,
  TriggerMenuList,
  textFieldAdapter,
} from "../src/trigger-menu"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined
const listeners: ((event: KeyboardEvent) => void)[] = []
afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  listeners
    .splice(0)
    .forEach((listener) => document.removeEventListener("keydown", listener))
  document.body.replaceChildren()
})

const people = ["Hollis Grant", "Inès Moreau"]

function listenForEscape() {
  const handled: boolean[] = []
  const listener = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      handled.push(event.defaultPrevented)
    }
  }
  document.addEventListener("keydown", listener)
  listeners.push(listener)
  return handled
}

function WithEditor() {
  const [editor, setEditor] = React.useState<TextEditorAdapter>()
  return (
    <TriggerMenu editor={editor} triggers={[{ char: "@", items: people }]}>
      <textarea
        aria-label="Message"
        ref={(field) => {
          if (field && editor?.element !== field) {
            setEditor(textFieldAdapter(field))
          }
        }}
      />
      <TriggerMenuContent>
        <TriggerMenuList />
      </TriggerMenuContent>
    </TriggerMenu>
  )
}

const listbox = () => document.querySelector("[role=listbox]")

async function escapeFromOpenMenu(ui: React.ReactNode) {
  const handled = listenForEscape()
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () => root!.render(ui))
  document.querySelector("textarea")!.focus()
  await React.act(() => type(document, "@"))
  expect(listbox()).not.toBeNull()
  await React.act(() => keys(document, ["Escape"]))
  expect(listbox()).toBeNull()
  return handled
}

test("an Escape that closes the menu reaches an earlier page listener as handled", async () => {
  const handled = await escapeFromOpenMenu(
    <TriggerMenu triggers={[{ char: "@", items: people }]}>
      <TriggerMenuInput aria-label="Message" />
      <TriggerMenuContent>
        <TriggerMenuList />
      </TriggerMenuContent>
    </TriggerMenu>
  )
  expect(handled).toEqual([true])
})

test("an Escape that closes the menu of an editor reaches an earlier page listener as handled", async () => {
  const handled = await escapeFromOpenMenu(<WithEditor />)
  expect(handled).toEqual([true])
})

test("an Escape with no menu open reaches the page unhandled", async () => {
  await escapeFromOpenMenu(<WithEditor />)
  const handled = listenForEscape()
  await React.act(() => keys(document, ["Escape"]))
  expect(handled).toEqual([false])
})
