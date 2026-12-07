import { render } from "@solidjs/web"
import { flush } from "solid-js"
import { afterEach, expect, test } from "vitest"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "../src/combobox"
import { Field, FieldDescription, FieldLabel } from "../src/field"

Element.prototype.scrollIntoView ??= () => {}
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let dispose: (() => void) | undefined
afterEach(() => {
  dispose?.()
  dispose = undefined
  document.body.replaceChildren()
})

async function mount(inPopup: boolean) {
  const container = document.body.appendChild(document.createElement("div"))
  dispose = render(
    () => (
      <Field>
        <FieldLabel>Project</FieldLabel>
        <Combobox defaultOpen>
          <ComboboxTrigger aria-label="Project: Studio library">
            Studio library
          </ComboboxTrigger>
          {!inPopup && <ComboboxInput aria-label="Search projects" />}
          <ComboboxContent>
            {inPopup && <ComboboxInput aria-label="Search projects" />}
            <ComboboxList>
              <ComboboxItem value="studio">Studio library</ComboboxItem>
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <FieldDescription>Where the file goes.</FieldDescription>
      </Field>
    ),
    container
  )
  flush()
  await new Promise((resolve) => setTimeout(resolve, 20))
  flush()
  return {
    input: container.querySelector('input[role="combobox"]')!,
    label: container.querySelector('[data-slot="field-label"]')!,
    description: container.querySelector('[data-slot="field-description"]')!,
  }
}

test("a search input in the popup keeps its own name in a Field", async () => {
  const { input, label, description } = await mount(true)
  expect(input.getAttribute("aria-label")).toBe("Search projects")
  expect(input.hasAttribute("aria-labelledby")).toBe(false)
  expect(input.getAttribute("aria-describedby") ?? "").not.toContain(
    description.id
  )
  expect(label.getAttribute("for")).not.toBe(input.id)
})

test("an input beside the trigger is the Field's control", async () => {
  const { input, label } = await mount(false)
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
  expect(label.getAttribute("for")).toBe(input.id)
})
