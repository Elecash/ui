import { NgTemplateOutlet } from "@angular/common"
import { Component } from "@angular/core"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogViewport,
  type DialogOpenChange,
} from "@ui-sdk/angular/dialog"
import {
  dialogViewportContentOptions,
  dialogViewportFixture,
  dialogViewportOptions,
  dialogViewportWrapped,
} from "../../../../../tests/fixtures/dialog-viewport"
import { mountAngular } from "../../angular-mount"
import { recordOpenChange } from "../dialog/shared"

@Component({
  imports: [
    NgTemplateOutlet,
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogTitle,
    DialogTrigger,
    DialogViewport,
  ],
  template: `
    <div class="fixture">
      <button>Before</button>
      <ng-container
        uiDialog
        [defaultOpen]="options.defaultOpen"
        [modal]="options.modal"
        [closeOnOutsidePress]="options.closeOnOutsidePress"
        [container]="options.container"
        [presentation]="options.presentation"
        (beforeOpenChange)="record('dialog', $event)"
      >
        <button uiDialogTrigger>{{ f.trigger }}</button>
        <div uiDialogBackdrop class="dialog-backdrop"></div>
        <div *uiDialogViewport="content" class="dialog-viewport">
          <ng-template #page>
            <div uiDialogContent class="dialog-page">
              <h2 uiDialogTitle class="title">{{ f.title }}</h2>
              <p class="long">{{ f.long }}</p>
              <ng-container
                uiDialog
                (beforeOpenChange)="record('nested', $event)"
              >
                <button uiDialogTrigger>{{ f.nested.trigger }}</button>
                <div *uiDialogContent class="dialog">
                  <h2 uiDialogTitle class="title">{{ f.nested.title }}</h2>
                  <button uiDialogClose>{{ f.nested.close }}</button>
                </div>
              </ng-container>
              <button uiDialogClose>{{ f.close }}</button>
            </div>
          </ng-template>
          @if (wrapped) {
            <div class="dialog-center">
              <ng-container *ngTemplateOutlet="page" />
            </div>
          } @else {
            <ng-container *ngTemplateOutlet="page" />
          }
        </div>
      </ng-container>
      <button>After</button>
    </div>
  `,
})
class Fixture {
  readonly f = dialogViewportFixture
  readonly options = dialogViewportOptions()
  readonly content = dialogViewportContentOptions()
  readonly wrapped = dialogViewportWrapped()

  record(name: string, change: DialogOpenChange) {
    recordOpenChange(name, change.value, change)
  }
}

function mount(root: HTMLElement) {
  return mountAngular(Fixture, root)
}

export { Fixture, mount }
