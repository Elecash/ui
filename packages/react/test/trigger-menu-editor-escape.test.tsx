// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { keys, type } from "../../core/src/testing/input"
import { Dialog, DialogContent, DialogTitle } from "../src/dialog"
import {
  type TextEditorAdapter,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuList,
  textFieldAdapter,
} from "../src/trigger-menu"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: "[popover][data-open] { display: block !important }",
  })
)

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

function Composer({ preventsEscape }: { preventsEscape: boolean }) {
  const [editor, setEditor] = React.useState<TextEditorAdapter>()
  return (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Compose</DialogTitle>
        <TriggerMenu
          editor={editor}
          triggers={[{ char: "/", items: ["Heading", "Quote"] }]}
        >
          <textarea
            aria-label="Message"
            ref={(field) => {
              if (!field || editor?.element === field) {
                return
              }
              if (preventsEscape) {
                field.addEventListener("keydown", (event) => {
                  if (event.key === "Escape") {
                    event.preventDefault()
                  }
                })
              }
              setEditor(textFieldAdapter(field))
            }}
          />
          <TriggerMenuContent>
            <TriggerMenuList />
          </TriggerMenuContent>
        </TriggerMenu>
      </DialogContent>
    </Dialog>
  )
}

const isOpen = (slot: string) =>
  !!document.querySelector(`[data-slot='${slot}'][data-open]`)

async function openMenu(preventsEscape: boolean) {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root!.render(<Composer preventsEscape={preventsEscape} />)
  )
  document.querySelector("textarea")!.focus()
  await React.act(() => type(document, "/"))
  expect(isOpen("trigger-menu-content")).toBe(true)
  expect(isOpen("dialog-content")).toBe(true)
}

test("Escape closes a trigger menu whose editor prevents the key, and not the dialog around it", async () => {
  await openMenu(true)
  await React.act(() => keys(document, ["Escape"]))
  expect(isOpen("trigger-menu-content")).toBe(false)
  expect(isOpen("dialog-content")).toBe(true)
})

test("Escape closes a trigger menu in a dialog, and a second press closes the dialog", async () => {
  await openMenu(false)
  await React.act(() => keys(document, ["Escape"]))
  expect(isOpen("trigger-menu-content")).toBe(false)
  expect(isOpen("dialog-content")).toBe(true)
  await React.act(() => keys(document, ["Escape"]))
  expect(isOpen("dialog-content")).toBe(false)
})
