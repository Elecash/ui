import { Component, signal } from "@angular/core"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/angular/tabs"
import {
  describeChange,
  tabsNumbersFixture,
} from "../../../../../tests/fixtures/tabs-numbers"
import { mountAngular } from "../../angular-mount"

@Component({
  imports: [Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div class="fixture">
      <button>Before</button>
      <div
        uiTabs
        class="tabs"
        [defaultValue]="f.defaultValue"
        (valueChange)="action.set(describe($event))"
      >
        <div uiTabsList class="tablist" [attr.aria-label]="f.label">
          @for (tab of f.tabs; track tab.value) {
            <button uiTabsTab class="tab" [value]="tab.value">
              {{ tab.label }}
            </button>
          }
        </div>
        @for (tab of f.tabs; track tab.value) {
          <div uiTabsPanel class="panel" [value]="tab.value">
            {{ tab.content }}
          </div>
        }
      </div>
      <output role="status" aria-label="Last action">{{ action() }}</output>
    </div>
  `,
})
class Fixture {
  readonly f = tabsNumbersFixture
  readonly describe = describeChange
  readonly action = signal("")
}

function mount(root: HTMLElement) {
  return mountAngular(Fixture, root)
}

export { Fixture, mount }
