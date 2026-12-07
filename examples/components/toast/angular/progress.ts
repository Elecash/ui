import { Component, DestroyRef, inject } from "@angular/core"
import {
  Toast,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/angular/toast"

@Component({
  imports: [Toast, ToastProgress, ToastRegion, ToastTitle],
  template: `
    <button (click)="toast('Changes saved')">Save Changes</button>
    <section uiToastRegion #region="uiToastRegion" [toaster]="toast">
      @for (item of region.state().toasts; track item.toast.id) {
        <li [uiToast]="item.toast">
          <div uiToastTitle></div>
          <div uiToastProgress></div>
        </li>
      }
    </section>
  `,
})
class Example {
  readonly toast = createToaster()

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.toast.dismiss()
    })
  }
}

export { Example }
