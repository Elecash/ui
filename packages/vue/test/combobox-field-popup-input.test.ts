// @vitest-environment jsdom
import { renderToString } from "@vue/server-renderer"
import { afterEach, expect, test } from "vitest"
import { createApp, createSSRApp, h, nextTick } from "vue"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "../src/combobox"
import { Field, FieldDescription, FieldLabel } from "../src/field"

Element.prototype.getAnimations ??= () => []
Element.prototype.scrollIntoView ??= () => {}
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

afterEach(() => document.body.replaceChildren())

const project = (inPopup: boolean) => () => {
  const input = () =>
    h(ComboboxInput, inPopup ? { "aria-label": "Search projects" } : null)
  return h(Field, null, () => [
    h(FieldLabel, null, () => "Project"),
    h(Combobox, { defaultOpen: true }, () => [
      h(
        ComboboxTrigger,
        { "aria-label": "Project: Studio library" },
        () => "Studio library"
      ),
      !inPopup && input(),
      h(ComboboxContent, null, () => [
        inPopup && input(),
        h(ComboboxList, null, () => [
          h(ComboboxItem, { value: "studio" }, () => "Studio library"),
        ]),
      ]),
    ]),
    h(FieldDescription, null, () => "Where the file goes."),
  ])
}

async function mount(inPopup: boolean) {
  const container = document.body.appendChild(document.createElement("div"))
  createApp({ render: project(inPopup) }).mount(container)
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 20))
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

test("a search input in the popup keeps its own name in the server's HTML", async () => {
  const container = document.createElement("div")
  container.innerHTML = await renderToString(createSSRApp(project(true)))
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
