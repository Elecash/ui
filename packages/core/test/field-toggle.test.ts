// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { field } from "../src/components/field/field"
import { toggle } from "../src/components/toggle/toggle"
import { toggleGroup } from "../src/components/toggle/toggle-group"
import { mount } from "../src/testing"

const mounts: { unmount: () => void }[] = []
afterEach(() => {
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  document.body.replaceChildren()
})

function inField<
  View extends { root: HTMLElement; settle: () => Promise<unknown> },
>(view: View) {
  const form = mount(
    field,
    {},
    `<root><label>Notifications</label><description>Sent by email.</description></root>`
  )
  mounts.push(form)
  form.part("root")!.append(view.root)
  return {
    form,
    label: form.part("label")!,
    description: form.part("description")!,
  }
}

test("a toggle in a field is its control: the label names and presses it", async () => {
  const view = mount(toggle, {}, `<root>On</root>`)
  mounts.push(view)
  const { label, description } = inField(view)
  await view.settle()
  const button = view.part("root")!
  expect(button.getAttribute("aria-labelledby")?.split(" ")).toEqual([
    label.id,
    button.id,
  ])
  expect(button.getAttribute("aria-describedby")).toBe(description.id)
  await view.click(label)
  expect(view.state.pressed).toBe(true)
})

test("a toggle rendered as a span still toggles when its field's label is pressed", async () => {
  const view = mount(toggle, {}, `<root as="span">On</root>`)
  mounts.push(view)
  const { label } = inField(view)
  await view.settle()
  expect(view.part("root")!.getAttribute("role")).toBe("button")
  await view.click(label)
  expect(view.state.pressed).toBe(true)
})

test("a toggle group in a field is its control: the label names it and focuses its first toggle", async () => {
  const view = mount(
    toggleGroup,
    {},
    `<group><button data-slot="toggle" tabindex="0">Email</button><button data-slot="toggle" tabindex="-1">SMS</button></group>`
  )
  mounts.push(view)
  const { label } = inField(view)
  await view.settle()
  const group = view.part("group")!
  expect(group.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
  const [first, second] = view.root.querySelectorAll('[data-slot="toggle"]')
  expect(first!.hasAttribute("aria-labelledby")).toBe(false)
  expect(second!.hasAttribute("aria-labelledby")).toBe(false)
  await view.click(label)
  expect(document.activeElement).toBe(first)
})

test("a toggle beside an input leaves the field to the input", async () => {
  const form = mount(
    field,
    {},
    `<root><label>Search</label><div><button data-slot="toggle" aria-pressed="false" aria-label="Match case"></button><input /></div></root>`
  )
  mounts.push(form)
  await form.settle()
  const label = form.part("label")!
  const input = form.root.querySelector("input")!
  expect(input.id).not.toBe("")
  expect(label.getAttribute("for")).toBe(input.id)
  expect(
    form.root.querySelector("button")!.hasAttribute("aria-labelledby")
  ).toBe(false)
})
