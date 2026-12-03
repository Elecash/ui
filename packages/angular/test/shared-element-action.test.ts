// @vitest-environment jsdom
import { Component, signal } from "@angular/core"
import { expect, test } from "vitest"
import { Button } from "../src/button"
import {
  Dialog,
  DialogClose,
  type DialogCloseAction,
  DialogContent,
  DialogTitle,
} from "../src/dialog"
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "../src/drawer"
import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastRegion,
} from "../src/toast"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [Button, Dialog, DialogClose, DialogContent, DialogTitle],
  template: `
    <ng-container uiDialog [(open)]="open">
      <div *uiDialogContent>
        <h2 uiDialogTitle>Profile</h2>
        <button id="save" uiDialogClose uiButton (action)="save($event)">
          Save
        </button>
      </div>
    </ng-container>
  `,
})
class DialogPage {
  readonly open = signal(true)
  readonly calls: string[] = []
  readonly waits: (() => void)[] = []

  save(action: DialogCloseAction) {
    this.calls.push(action.source)
    action.waitUntil(new Promise<void>((done) => this.waits.push(done)))
  }
}

@Component({
  selector: "test-root",
  imports: [Button, Drawer, DrawerClose, DrawerContent, DrawerTitle],
  template: `
    <ng-container uiDrawer [(open)]="open">
      <div *uiDrawerContent>
        <h2 uiDrawerTitle>Filters</h2>
        <button id="save" uiDrawerClose uiButton (action)="calls.push(1)">
          Done
        </button>
      </div>
    </ng-container>
  `,
})
class DrawerPage {
  readonly open = signal(true)
  readonly calls: number[] = []
}

@Component({
  selector: "test-root",
  imports: [Button, ToastRegion, Toast, ToastAction, ToastClose],
  template: `
    <section uiToastRegion #region="uiToastRegion" [toaster]="toaster">
      @for (item of region.state().toasts; track item.toast.id) {
        <li *uiToast="item.toast">
          <button
            id="retry"
            uiToastAction
            uiButton
            [dismiss]="false"
            (action)="calls.push('retry')"
          >
            Retry
          </button>
          <button id="keep" uiToastClose uiButton (action)="calls.push('keep')">
            Keep
          </button>
        </li>
      }
    </section>
  `,
})
class ToastPage {
  readonly toaster = createToaster()
  readonly calls: string[] = []
}

test("a dialog's Close that's a button runs its action once per press, and waits on its promise", async () => {
  const { instance, settle } = await mount(DialogPage)
  const save = () => document.querySelector<HTMLElement>("#save")
  save()!.click()
  await settle()
  expect(instance.calls).toHaveLength(1)
  expect(instance.waits).toHaveLength(1)
  expect(save()!.getAttribute("aria-busy")).toBe("true")
  expect(save()!.hasAttribute("data-pending")).toBe(true)
  save()!.click()
  await settle()
  expect(instance.calls).toHaveLength(1)
  instance.waits[0]!()
  await new Promise((resolve) => setTimeout(resolve))
  await settle()
  expect(instance.open()).toBe(false)
})

test("a drawer's Close that's a button runs its action once per press", async () => {
  const { instance, settle } = await mount(DrawerPage)
  document.querySelector<HTMLElement>("#save")!.click()
  await settle()
  expect(instance.calls).toEqual([1])
})

test("a toast's action and Close that are buttons run their action once per press", async () => {
  const { instance, settle } = await mount(ToastPage)
  instance.toaster("Archived", { duration: Infinity })
  await settle()
  document.querySelector<HTMLElement>("#retry")!.click()
  await settle()
  expect(instance.calls).toEqual(["retry"])
  document.querySelector<HTMLElement>("#keep")!.click()
  await settle()
  expect(instance.calls).toEqual(["retry", "keep"])
})
