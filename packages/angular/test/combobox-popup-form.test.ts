// @vitest-environment jsdom
import { Component } from "@angular/core"
import { expect, test } from "vitest"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  ComboboxTrigger,
} from "../src/combobox"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [
    Combobox,
    ComboboxContent,
    ComboboxInput,
    ComboboxList,
    ComboboxTrigger,
  ],
  template: `
    <form id="form">
      <ng-container
        uiCombobox
        name="country"
        defaultValue="jp"
        [items]="countries"
      >
        <button uiComboboxTrigger id="trigger">Country</button>
        <div *uiComboboxContent>
          <input uiComboboxInput aria-label="Search countries" />
          <div uiComboboxList></div>
        </div>
      </ng-container>
    </form>
  `,
})
class PopupCombobox {
  readonly countries = [
    { value: "fr", label: "France" },
    { value: "jp", label: "Japan" },
  ]
}

test("a combobox whose input sits in its popup submits its value open or closed", async () => {
  const { host, settle } = await mount(PopupCombobox)
  const form = host.querySelector<HTMLFormElement>("#form")!
  const trigger = host.querySelector<HTMLElement>("#trigger")!
  const seen = [new FormData(form).get("country")]
  for (let press = 0; press < 4; press++) {
    trigger.click()
    await settle()
    seen.push(new FormData(form).get("country"))
  }
  expect(seen).toEqual(["jp", "jp", "jp", "jp", "jp"])
})
