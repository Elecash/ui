// @vitest-environment jsdom
import { Component } from "@angular/core"
import { expect, test, vi } from "vitest"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "../src/combobox"
import { Field, FieldDescription, FieldLabel } from "../src/field"
import { mount } from "./mount"

HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

const imports = [
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  Field,
  FieldDescription,
  FieldLabel,
]

@Component({
  selector: "test-root",
  imports,
  template: `
    <div uiField>
      <label uiFieldLabel>Project</label>
      <ng-container uiCombobox defaultOpen>
        <button uiComboboxTrigger aria-label="Project: Studio library">
          Studio library
        </button>
        <div *uiComboboxContent>
          <input uiComboboxInput aria-label="Search projects" />
          <div uiComboboxList>
            <div uiComboboxItem value="studio">Studio library</div>
          </div>
        </div>
      </ng-container>
      <p uiFieldDescription>Where the file goes.</p>
    </div>
  `,
})
class PopupInput {}

@Component({
  selector: "test-root",
  imports,
  template: `
    <div uiField>
      <label uiFieldLabel>Project</label>
      <ng-container uiCombobox defaultOpen>
        <input uiComboboxInput aria-label="Search projects" />
        <button uiComboboxTrigger aria-label="Show projects">▾</button>
        <div *uiComboboxContent>
          <div uiComboboxList>
            <div uiComboboxItem value="studio">Studio library</div>
          </div>
        </div>
      </ng-container>
      <p uiFieldDescription>Where the file goes.</p>
    </div>
  `,
})
class InlineInput {}

async function parts(component: typeof PopupInput | typeof InlineInput) {
  const { host, settle } = await mount(component)
  await vi.waitFor(() =>
    expect(host.querySelector('[data-slot="combobox-item"]')).not.toBeNull()
  )
  await settle()
  return {
    input: host.querySelector('input[role="combobox"]')!,
    label: host.querySelector('[data-slot="field-label"]')!,
    description: host.querySelector('[data-slot="field-description"]')!,
  }
}

test("a search input in the popup keeps its own name in a Field", async () => {
  const { input, label, description } = await parts(PopupInput)
  expect(input.getAttribute("aria-label")).toBe("Search projects")
  expect(input.hasAttribute("aria-labelledby")).toBe(false)
  expect(input.getAttribute("aria-describedby") ?? "").not.toContain(
    description.id
  )
  expect(label.getAttribute("for")).not.toBe(input.id)
})

test("an input beside the trigger is the Field's control", async () => {
  const { input, label } = await parts(InlineInput)
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
  expect(label.getAttribute("for")).toBe(input.id)
})
