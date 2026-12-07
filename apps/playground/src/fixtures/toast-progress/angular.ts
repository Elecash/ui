import { Component, signal } from "@angular/core"
import {
  Toast,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/angular/toast"
import { toastProgressFixture } from "../../../../../tests/fixtures/toast-progress"
import { mountAngular } from "../../angular-mount"

@Component({
  imports: [Toast, ToastProgress, ToastRegion, ToastTitle],
  template: `
    <div class="fixture">
      <button>Before</button>
      <button (click)="toast(f.title, { id: f.id, duration: f.duration })">
        {{ f.show }}
      </button>
      <button (click)="toast(f.kept, { duration: forever })">
        {{ f.keep }}
      </button>
      <button (click)="toast.update(f.id, { title: f.updated })">
        {{ f.update }}
      </button>
      <button (click)="bar.set(!bar())">{{ f.bar }}</button>
      <section
        uiToastRegion
        #region="uiToastRegion"
        [toaster]="toast"
        class="toast-region"
      >
        @for (item of region.state().toasts; track item.toast.id) {
          <li [uiToast]="item.toast" class="toast">
            <div uiToastTitle></div>
            @if (bar()) {
              <div uiToastProgress class="toast-progress"></div>
            }
          </li>
        }
      </section>
    </div>
  `,
})
class Fixture {
  readonly f = toastProgressFixture
  readonly toast = createToaster()
  readonly forever = Infinity
  readonly bar = signal(true)
}

function mount(root: HTMLElement) {
  return mountAngular(Fixture, root)
}

export { Fixture, mount }
