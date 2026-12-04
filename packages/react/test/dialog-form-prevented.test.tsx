// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { Dialog, DialogContent, DialogTitle } from "../src/dialog"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  document.body.replaceChildren()
})

async function submit(handle: (event: React.FormEvent) => void) {
  const onOpenChange = vi.fn()
  const host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
  await React.act(async () =>
    root!.render(
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Edit</DialogTitle>
          <form method="dialog" onSubmit={handle}>
            <button value="save">Save</button>
          </form>
        </DialogContent>
      </Dialog>
    )
  )
  const form = document.querySelector("form")!
  await React.act(async () => {
    form.requestSubmit(form.querySelector("button"))
    await new Promise((resolve) => setTimeout(resolve))
  })
  return onOpenChange.mock.calls.map(([open, details]) => [
    open,
    details.reason,
    details.returnValue,
  ])
}

test("a method dialog form closes the dialog with its submitter's value", async () => {
  expect(await submit(() => {})).toEqual([[false, "close-press", "save"]])
})

test("a method dialog form whose submit is prevented leaves the dialog open", async () => {
  expect(await submit((event) => event.preventDefault())).toEqual([])
})

test("a method dialog form whose submit is stopped still closes the dialog", async () => {
  expect(await submit((event) => event.stopPropagation())).toEqual([
    [false, "close-press", "save"],
  ])
})
