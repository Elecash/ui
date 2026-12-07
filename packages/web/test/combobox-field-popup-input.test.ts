// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test } from "vitest"
import { defineComboboxElements } from "../src/combobox"
import { defineFieldElements } from "../src/field"

const wait = () => new Promise((resolve) => setTimeout(resolve, 20))

beforeAll(() => {
  Element.prototype.getAnimations ??= () => []
  Element.prototype.scrollIntoView ??= () => {}
  HTMLElement.prototype.showPopover ??= function () {}
  HTMLElement.prototype.hidePopover ??= function () {}
  ElementInternals.prototype.setFormValue ??= () => {}
  ElementInternals.prototype.setValidity ??= () => {}
  defineFieldElements()
  defineComboboxElements()
})

afterEach(() => document.body.replaceChildren())

const inline = `<ui-combobox-input><input /></ui-combobox-input>`
const search = `<ui-combobox-input><input aria-label="Search projects" /></ui-combobox-input>`

function project(
  inPopup: boolean,
  open: boolean,
  triggerLabel = "Project: Studio library"
) {
  document.body.innerHTML = `
    <ui-field>
      <ui-field-label>Project</ui-field-label>
      <ui-combobox${open ? " default-open" : ""}>
        <ui-combobox-trigger><button${triggerLabel ? ` aria-label="${triggerLabel}"` : ""}>Studio library</button></ui-combobox-trigger>
        ${inPopup ? "" : inline}
        <ui-combobox-content>
          ${inPopup ? search : ""}
          <ui-combobox-list>
            <ui-combobox-item value="studio" label="Studio library">Studio library</ui-combobox-item>
          </ui-combobox-list>
        </ui-combobox-content>
      </ui-combobox>
      <ui-field-description>Where the file goes.</ui-field-description>
    </ui-field>`
  return {
    input: document.querySelector("input")!,
    label: document.querySelector("ui-field-label")!,
    description: document.querySelector("ui-field-description")!,
  }
}

test.each([
  ["open", true],
  ["closed", false],
])(
  "a search input in a %s popup keeps its own name in a field",
  async (_, open) => {
    const { input, description } = project(true, open)
    await wait()
    expect(input.getAttribute("aria-label")).toBe("Search projects")
    expect(input.hasAttribute("aria-labelledby")).toBe(false)
    expect(input.getAttribute("aria-describedby") ?? "").not.toContain(
      description.id
    )
  }
)

test("an input beside the trigger is the field's control", async () => {
  const { input, label } = project(false, true)
  await wait()
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
})

function moveToHeader(input: HTMLInputElement) {
  const header = document.createElement("div")
  header.setAttribute("data-slot", "combobox-header")
  header.append(input.closest("ui-combobox-input")!)
  document.querySelector("ui-combobox-content")!.prepend(header)
}

test("an input beside the trigger stays the field's control while a sheet holds it in the popup", async () => {
  const { input, label } = project(false, true)
  await wait()
  moveToHeader(input)
  await wait()
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
})

test("an input elsewhere in the popup isn't the field's control", async () => {
  const { input, description } = project(false, true)
  await wait()
  const filter = document.createElement("input")
  document.querySelector("ui-combobox-content")!.prepend(filter)
  input.closest("ui-combobox-input")!.remove()
  await wait()
  expect(filter.hasAttribute("aria-labelledby")).toBe(false)
  expect(filter.getAttribute("aria-describedby") ?? "").not.toContain(
    description.id
  )
})

test("a search input in the popup keeps its own name while a sheet holds it in the header", async () => {
  const { input, description } = project(true, true)
  await wait()
  moveToHeader(input)
  await wait()
  expect(input.hasAttribute("aria-labelledby")).toBe(false)
  expect(input.getAttribute("aria-describedby") ?? "").not.toContain(
    description.id
  )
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

test.each([
  ["open", true],
  ["closed", false],
])(
  "the trigger is the field's control when the input is in a %s popup",
  async (_, open) => {
    const { description } = project(true, open, "")
    await wait()
    const trigger = document.querySelector("button")!
    expect(nameOf(trigger)).toBe("Project Studio library")
    expect(trigger.getAttribute("aria-describedby")).toBe(description.id)
  }
)

test("the trigger's own aria-label names it in place of the field's label", async () => {
  const { description } = project(true, false)
  await wait()
  const trigger = document.querySelector("button")!
  expect(nameOf(trigger)).toBe("Project: Studio library")
  expect(trigger.getAttribute("aria-describedby")).toBe(description.id)
})

test("the trigger isn't the field's control beside an input", async () => {
  project(false, true)
  await wait()
  const trigger = document.querySelector("button")!
  expect(trigger.hasAttribute("aria-labelledby")).toBe(false)
  expect(trigger.hasAttribute("aria-describedby")).toBe(false)
})
