// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Checkbox } from "../src/checkbox"
import { Combobox, ComboboxInput, ComboboxLabel } from "../src/combobox"
import { Field, FieldLabel } from "../src/field"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"
import { Select, SelectLabel, SelectTrigger, SelectValue } from "../src/select"
import { Switch } from "../src/switch"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined

async function render(element: React.ReactNode) {
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  await React.act(async () => root!.render(element))
  return container
}

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

test("a trigger keeps the label it's given after the select's own label mounts", async () => {
  const view = await render(
    <>
      <span id="mine">Plan</span>
      <Select items={["Free", "Pro"]}>
        <SelectLabel>Tier</SelectLabel>
        <SelectTrigger aria-labelledby="mine">
          <SelectValue />
        </SelectTrigger>
      </Select>
    </>
  )
  await React.act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
  expect(view.querySelector("button")!.getAttribute("aria-labelledby")).toBe(
    "mine"
  )
})

test("a field's label names a combobox input over the combobox's own label", async () => {
  const view = await render(
    <Field>
      <FieldLabel>Fruit</FieldLabel>
      <Combobox>
        <ComboboxLabel>Pick one</ComboboxLabel>
        <ComboboxInput />
      </Combobox>
    </Field>
  )
  const label = view.querySelector('[data-slot="field-label"]')!
  expect(view.querySelector("input")!.getAttribute("aria-labelledby")).toBe(
    label.id
  )
})

test("a combobox input inside a labelled field keeps the label reference passed to it", async () => {
  const view = await render(
    <>
      <span id="mine">Favorite</span>
      <Field>
        <FieldLabel>Fruit</FieldLabel>
        <Combobox>
          <ComboboxLabel>Pick one</ComboboxLabel>
          <ComboboxInput aria-labelledby="mine" />
        </Combobox>
      </Field>
    </>
  )
  expect(view.querySelector("input")!.getAttribute("aria-labelledby")).toBe(
    "mine"
  )
})

test("a popover's content takes the label it's given over its trigger's name", async () => {
  await render(
    <Popover defaultOpen>
      <PopoverTrigger>Add deliverable</PopoverTrigger>
      <PopoverContent aria-label="Add a deliverable">
        <input aria-label="Name" />
      </PopoverContent>
    </Popover>
  )
  const content = document.querySelector('[data-slot="popover-content"]')!
  expect(content.getAttribute("aria-label")).toBe("Add a deliverable")
  expect(content.hasAttribute("aria-labelledby")).toBe(false)
})

test("a popover's content goes back to its trigger's name when its label is taken away", async () => {
  const view = (label?: string) => (
    <Popover defaultOpen>
      <PopoverTrigger>Add deliverable</PopoverTrigger>
      <PopoverContent aria-label={label}>
        <input aria-label="Name" />
      </PopoverContent>
    </Popover>
  )
  await render(view("Add a deliverable"))
  const content = document.querySelector('[data-slot="popover-content"]')!
  await React.act(async () => root!.render(view()))
  await React.act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
  expect(content.hasAttribute("aria-label")).toBe(false)
  expect(content.getAttribute("aria-labelledby")).toBe(
    document.querySelector('[data-slot="popover-trigger"]')!.id
  )
})

test("a menu's content takes the label it's given over its trigger's name", async () => {
  await render(
    <Menu defaultOpen>
      <MenuTrigger aria-label="More">⋯</MenuTrigger>
      <MenuContent aria-label="Row actions">
        <MenuItem value="copy">Copy</MenuItem>
      </MenuContent>
    </Menu>
  )
  await React.act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
  const content = document.querySelector('[data-slot="menu-content"]')!
  expect(content.getAttribute("aria-label")).toBe("Row actions")
  expect(content.hasAttribute("aria-labelledby")).toBe(false)
})

test("a checkbox and a switch keep the tabindex they're given, like a button", async () => {
  const view = await render(
    <>
      <Checkbox aria-label="Remember me" tabIndex={3} />
      <Switch aria-label="Alerts" tabIndex={-1} />
    </>
  )
  expect(
    view.querySelector('[role="checkbox"]')!.getAttribute("tabindex")
  ).toBe("3")
  expect(view.querySelector('[role="switch"]')!.getAttribute("tabindex")).toBe(
    "-1"
  )
})

test("a checkbox rendered as an element that takes no focus is still a tab stop", async () => {
  const view = await render(
    <Checkbox aria-label="Remember me" render={<span />} />
  )
  expect(
    view.querySelector('[role="checkbox"]')!.getAttribute("tabindex")
  ).toBe("0")
})
