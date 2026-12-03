// @vitest-environment jsdom
import { Component, signal } from "@angular/core"
import { expect, test } from "vitest"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
} from "../src/alert-dialog"
import { Button } from "../src/button"
import { Toggle } from "../src/toggle"
import { Toolbar, ToolbarButton } from "../src/toolbar"
import { mount } from "./mount"

const template = `
  <div uiToolbar aria-label="Text style">
    <button uiToolbarButton uiToggle aria-label="Bold">B</button>
    <button uiToolbarButton uiToggle aria-label="Italic">I</button>
    <button uiToolbarButton aria-label="Share">S</button>
  </div>
`

@Component({
  selector: "test-root",
  imports: [Toggle, Toolbar, ToolbarButton],
  template,
})
class ToggleFirst {}

@Component({
  selector: "test-root",
  imports: [Toolbar, ToolbarButton, Toggle],
  template,
})
class ToggleLast {}

test.each([
  ["toggle", ToggleFirst],
  ["toolbar", ToggleLast],
])(
  "a toolbar button that's a toggle keeps the toolbar's tab stop, %s imported first",
  async (_, component) => {
    await mount(component)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(
      [...document.querySelectorAll("button")].map((button) =>
        button.getAttribute("tabindex")
      )
    ).toEqual(["0", "-1", "-1"])
    const bold = document.querySelector<HTMLElement>("button")!
    bold.focus()
    bold.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    )
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(
      [...document.querySelectorAll("button")].map((button) =>
        button.getAttribute("tabindex")
      )
    ).toEqual(["-1", "0", "-1"])
  }
)

const dialog = `
  <ng-container uiAlertDialog [(open)]="open">
    <div *uiAlertDialogContent>
      <h2 uiAlertDialogTitle>Delete the file?</h2>
      <button id="cancel" uiAlertDialogClose uiButton>Cancel</button>
      <button id="delete" uiAlertDialogClose (action)="remove($event)">Delete</button>
    </div>
  </ng-container>
`

class Pending {
  readonly open = signal(true)
  remove(event: { waitUntil(promise: Promise<unknown>): void }) {
    event.waitUntil(new Promise(() => {}))
  }
}

@Component({
  selector: "test-root",
  imports: [
    AlertDialog,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogTitle,
    Button,
  ],
  template: dialog,
})
class CloseFirst extends Pending {}

@Component({
  selector: "test-root",
  imports: [
    Button,
    AlertDialog,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogTitle,
  ],
  template: dialog,
})
class ButtonFirst extends Pending {}

test.each([
  ["close", CloseFirst],
  ["button", ButtonFirst],
])(
  "a close that's also a button keeps the button's slot, %s imported first",
  async (_, component) => {
    const { settle } = await mount(component)
    const cancel = document.getElementById("cancel")!
    expect(cancel.getAttribute("data-slot")).toBe("button")
    document.getElementById("delete")!.click()
    await settle()
    expect(cancel.getAttribute("data-slot")).toBe("button")
    expect(cancel.getAttribute("aria-disabled")).toBe("true")
  }
)
