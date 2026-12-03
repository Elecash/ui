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
import { mount } from "./mount"

const template = `
  <ng-container uiAlertDialog [(open)]="open">
    <div *uiAlertDialogContent>
      <h2 uiAlertDialogTitle>Remove the file?</h2>
      <button id="archive" uiAlertDialogClose value="archive" disabled>Archive</button>
      <button id="later" uiAlertDialogClose uiButton value="later" [disabled]="true">Later</button>
      <button id="delete" uiAlertDialogClose value="delete" (action)="remove($event)">Delete</button>
      @if (more()) {
        <button id="next" uiAlertDialogClose value="next" disabled>Next</button>
      }
    </div>
  </ng-container>
`

class Page {
  readonly open = signal(true)
  readonly more = signal(false)
  fail: (reason: unknown) => void = () => {}
  remove(event: { waitUntil(promise: Promise<unknown>): void }) {
    event.waitUntil(new Promise((_, reject) => (this.fail = reject)))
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
  template,
})
class CloseFirst extends Page {}

@Component({
  selector: "test-root",
  imports: [
    Button,
    AlertDialog,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogTitle,
  ],
  template,
})
class ButtonFirst extends Page {}

test.each([
  ["close", CloseFirst],
  ["button", ButtonFirst],
])(
  "a disabled close stays disabled while another close's action runs and fails, %s imported first",
  async (_, component) => {
    const { instance, settle } = await mount(component)
    const disabled = () =>
      ["archive", "later"].map(
        (id) => document.getElementById(id)?.hasAttribute("disabled") ?? null
      )
    expect(disabled()).toEqual([true, true])
    document.getElementById("delete")!.click()
    await settle()
    expect(disabled()).toEqual([true, true])
    instance.more.set(true)
    await settle()
    expect(document.getElementById("next")?.hasAttribute("disabled")).toBe(true)
    instance.fail(new Error("offline"))
    await new Promise((resolve) => setTimeout(resolve))
    await settle()
    expect(instance.open()).toBe(true)
    expect(disabled()).toEqual([true, true])
  }
)
