// @vitest-environment jsdom
import { settle } from "@ui-sdk/core/testing"
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { createAgent } from "../src/agent"
import { Button } from "../src/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "../src/dialog"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
// Browsers reflect `inert` to the attribute, which a modal sets on the page
// behind it. jsdom doesn't.
Object.defineProperty(HTMLElement.prototype, "inert", {
  configurable: true,
  get(this: HTMLElement) {
    return this.hasAttribute("inert")
  },
  set(this: HTMLElement, value: boolean) {
    this.toggleAttribute("inert", value)
  },
})
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: "[popover][data-open] { display: block !important }",
  })
)
Element.prototype.checkVisibility ??= function (this: Element) {
  for (let node: Element | null = this; node; node = node.parentElement) {
    if (getComputedStyle(node).display === "none") {
      return false
    }
  }
  return this.isConnected
}

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  document.body.replaceChildren()
})

const people = (count: number, domain = "example.com") =>
  Array.from({ length: count }, (_, at) => `person${at}@${domain}`)

function People({
  emails,
  action,
  onRowPress,
}: {
  emails: string[]
  action: string
  onRowPress: () => void
}) {
  return (
    <table>
      <tbody>
        {emails.map((email) => (
          <tr key={email}>
            <td>{email}</td>
            <td>
              <Button onClick={onRowPress}>{action}</Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

async function mount(children: React.ReactNode) {
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  await React.act(async () => root!.render(children))
  await React.act(settle)
}

async function mountWithDialog() {
  const onRowPress = vi.fn()
  const onDelete = vi.fn()
  await mount(
    <>
      <People emails={people(30)} action="Delete" onRowPress={onRowPress} />
      <People
        emails={people(3, "example.org")}
        action="Archive"
        onRowPress={onRowPress}
      />
      <Dialog defaultOpen>
        <DialogBackdrop />
        <DialogContent>
          <DialogTitle>Delete person0@example.com?</DialogTitle>
          <DialogClose>Cancel</DialogClose>
          <Button data-agent-confirm="Deletes the user" onClick={onDelete}>
            Delete
          </Button>
        </DialogContent>
      </Dialog>
    </>
  )
  return { onRowPress, onDelete }
}

test("a button's name in an open modal dialog means the dialog's button, not the ones behind it", async () => {
  const { onRowPress, onDelete } = await mountWithDialog()
  const outcome = await createAgent().act({
    steps: [{ ref: "Delete", action: "press" }],
  })
  expect(outcome.error?.message).toMatch(/^Needs a person: "Deletes the user"/)
  expect(onDelete).not.toHaveBeenCalled()
  expect(onRowPress).not.toHaveBeenCalled()
})

test("a name only the page behind an open modal dialog holds fails with what is open, not the rows", async () => {
  const { onRowPress } = await mountWithDialog()
  const outcome = await createAgent().act({
    steps: [{ ref: "Archive", action: "press" }],
  })
  expect(outcome.error?.message).toMatch(
    /^"Archive" is behind Delete person0@example\.com\? \(c\d+\), which is open\. Finish that or close it first\./
  )
  expect(outcome.error?.message).not.toContain("person1@example.org")
  expect(onRowPress).not.toHaveBeenCalled()
})

test("a name that fits many components lists 30 of them and counts the rest", async () => {
  const onRowPress = vi.fn()
  await mount(
    <People emails={people(40)} action="Archive" onRowPress={onRowPress} />
  )
  const outcome = await createAgent().act({
    steps: [{ ref: "Archive", action: "press" }],
  })
  expect(outcome.error?.message).toMatch(
    /^"Archive" names 40 components: .*person29@example\.com\), and 10 more\. Use a ref/
  )
  expect(outcome.error?.message).not.toContain("person30@example.com")
  expect(onRowPress).not.toHaveBeenCalled()
})
