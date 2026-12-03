// @vitest-environment jsdom
import { Component } from "@angular/core"
import { expect, test } from "vitest"
import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastRegion,
  ToastTitle,
} from "../src/toast"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [Toast, ToastAction, ToastClose, ToastRegion, ToastTitle],
  template: `
    <form (submit)="$event.preventDefault(); submits = submits + 1">
      <section uiToastRegion #region="uiToastRegion" [toaster]="toaster">
        @for (item of region.state().toasts; track item.toast.id) {
          <li [uiToast]="item.toast">
            <div uiToastTitle></div>
            <button uiToastAction [dismiss]="false"></button>
            <button uiToastClose aria-label="Close"></button>
          </li>
        }
      </section>
    </form>
  `,
})
class InForm {
  readonly toaster = createToaster({ duration: Infinity })
  submits = 0
}

test("a toast's own buttons inside a form don't submit it", async () => {
  HTMLElement.prototype.showPopover ??= function () {}
  HTMLElement.prototype.hidePopover ??= function () {}
  const { instance, settle } = await mount(InForm)
  instance.toaster("Saved", {
    action: { label: "Undo", onAction: () => {} },
    cancel: { label: "Dismiss" },
  })
  await settle()
  const action = document.querySelector<HTMLElement>("[uiToastAction]")!
  const close = document.querySelector<HTMLElement>("[uiToastClose]")!
  expect(action.closest("form")).not.toBeNull()
  action.click()
  await settle()
  close.click()
  await settle()
  expect(instance.submits).toBe(0)
  expect(action.getAttribute("type")).toBe("button")
  expect(close.getAttribute("type")).toBe("button")
})
