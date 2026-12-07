// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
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

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
Element.prototype.scrollIntoView ??= () => {}
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

function Project({
  inPopup,
  triggerLabel = "Project: Studio library",
}: {
  inPopup: boolean
  triggerLabel?: string
}) {
  return (
    <Field>
      <FieldLabel>Project</FieldLabel>
      <Combobox defaultOpen>
        <ComboboxTrigger aria-label={triggerLabel}>
          Studio library
        </ComboboxTrigger>
        {!inPopup && <ComboboxInput />}
        <ComboboxContent>
          {inPopup && <ComboboxInput aria-label="Search projects" />}
          <ComboboxList>
            <ComboboxItem value="studio">Studio library</ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>Where the file goes.</FieldDescription>
    </Field>
  )
}

async function mount(inPopup: boolean, triggerLabel?: string) {
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  await React.act(async () =>
    root!.render(<Project inPopup={inPopup} triggerLabel={triggerLabel} />)
  )
  await React.act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
  return container
}

function expectOwnName(container: Element) {
  const input = container.querySelector('input[role="combobox"]')!
  const label = container.querySelector('[data-slot="field-label"]')!
  const description = container.querySelector(
    '[data-slot="field-description"]'
  )!
  expect(input.getAttribute("aria-label")).toBe("Search projects")
  expect(input.hasAttribute("aria-labelledby")).toBe(false)
  expect(input.getAttribute("aria-describedby") ?? "").not.toContain(
    description.id
  )
  expect(label.getAttribute("for")).not.toBe(input.id)
}

test("a search input in the popup keeps its own name in a Field", async () => {
  expectOwnName(await mount(true))
})

test("a search input in the popup keeps its own name in the server's HTML", () => {
  const container = document.createElement("div")
  container.innerHTML = renderToString(<Project inPopup />)
  expect(container.querySelector('input[role="combobox"]')).not.toBeNull()
  expectOwnName(container)
})

test("an input beside the trigger is the Field's control", async () => {
  const container = await mount(false)
  const input = container.querySelector('input[role="combobox"]')!
  const label = container.querySelector('[data-slot="field-label"]')!
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
  expect(label.getAttribute("for")).toBe(input.id)
})

function nameOf(el: Element) {
  const ids = el.getAttribute("aria-labelledby")
  return ids
    ? ids
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent)
        .join(" ")
    : el.getAttribute("aria-label")
}

test("the trigger is the Field's control when the input is in the popup", async () => {
  const container = await mount(true, "")
  const trigger = container.querySelector('[data-slot="combobox-trigger"]')!
  const description = container.querySelector(
    '[data-slot="field-description"]'
  )!
  expect(nameOf(trigger)).toBe("Project Studio library")
  expect(trigger.getAttribute("aria-describedby")).toBe(description.id)
})

test("the trigger's own aria-label names it in place of the Field's label", async () => {
  const container = await mount(true)
  const trigger = container.querySelector('[data-slot="combobox-trigger"]')!
  const description = container.querySelector(
    '[data-slot="field-description"]'
  )!
  expect(nameOf(trigger)).toBe("Project: Studio library")
  expect(trigger.getAttribute("aria-describedby")).toBe(description.id)
})

test("the trigger isn't the Field's control beside an input", async () => {
  const container = await mount(false)
  const trigger = container.querySelector('[data-slot="combobox-trigger"]')!
  expect(trigger.hasAttribute("aria-labelledby")).toBe(false)
  expect(trigger.hasAttribute("aria-describedby")).toBe(false)
})
