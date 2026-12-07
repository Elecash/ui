import { Component } from "@angular/core"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@ui-sdk/angular/combobox"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/angular/field"
import { fieldPopupFixture } from "../../../../../tests/fixtures/field"
import { presentationOption } from "../../../../../tests/fixtures/presentation"
import { mountAngular } from "../../angular-mount"

@Component({
  imports: [
    Combobox,
    ComboboxContent,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
    Field,
    FieldDescription,
    FieldLabel,
  ],
  template: `
    <div class="fixture">
      <button>Before</button>
      <div uiField>
        <label uiFieldLabel>{{ f.project.label }}</label>
        <ng-container uiCombobox [presentation]="presentation">
          @if (inPopup) {
            <button uiComboboxTrigger>{{ f.project.items[0].label }}</button>
          } @else {
            <input uiComboboxInput class="input" />
            <button uiComboboxTrigger [attr.aria-label]="f.project.trigger">
              ▾
            </button>
          }
          <div *uiComboboxContent class="popup list-popup">
            @if (inPopup) {
              <input uiComboboxInput [attr.aria-label]="f.project.search" />
            }
            <div uiComboboxList>
              @for (item of f.project.items; track item.value) {
                <div uiComboboxItem class="item" [value]="item.value">
                  {{ item.label }}
                </div>
              }
            </div>
          </div>
        </ng-container>
        <p uiFieldDescription>{{ f.project.description }}</p>
      </div>
    </div>
  `,
})
class Fixture {
  readonly f = fieldPopupFixture
  readonly presentation = presentationOption().presentation
  readonly inPopup = new URLSearchParams(location.search).has("in-popup")
}

function mount(root: HTMLElement) {
  return mountAngular(Fixture, root)
}

export { Fixture, mount }
