// @vitest-environment jsdom
import { Component } from "@angular/core"
import { expect, test } from "vitest"
import {
  createToaster,
  Toast,
  ToastClose,
  ToastRegion,
  ToastTitle,
} from "../src/toast"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [Toast, ToastClose, ToastRegion, ToastTitle],
  template: `
    <section uiToastRegion #region="uiToastRegion" [toaster]="toaster">
      @for (item of region.state().toasts; track item.toast.id) {
        <li [uiToast]="item.toast">
          <div uiToastTitle></div>
          <button
            uiToastClose
            type="button"
            aria-label="Close notification"
          ></button>
          <button uiToastClose type="button" title="Close"></button>
          <button uiToastClose type="button" class="cancel"></button>
        </li>
      }
    </section>
  `,
})
class NamedClose {
  readonly toaster = createToaster({ duration: Infinity })
}

test("an empty close with a name of its own doesn't show the cancel label", async () => {
  const { instance, settle } = await mount(NamedClose)
  instance.toaster("Archived", { cancel: { label: "Dismiss" } })
  await settle()
  const closes = [...document.querySelectorAll("[uiToastClose]")]
  expect(closes.map((close) => close.textContent)).toEqual(["", "", "Dismiss"])
})
