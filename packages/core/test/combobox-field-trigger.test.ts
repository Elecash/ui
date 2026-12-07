// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { combobox as bareCombobox } from "../src/components/combobox/combobox"
import { comboboxTrigger } from "../src/components/combobox/combobox-parts"
import { field } from "../src/components/field/field"
import { renderedAt } from "../src/foundation/platform/platform"
import { mount } from "../src/testing"

const combobox = Object.assign(
  (options: Parameters<typeof bareCombobox>[0]) => {
    const instance = bareCombobox(options)
    instance.use(comboboxTrigger)
    return instance
  },
  bareCombobox,
  { slots: { ...bareCombobox.slots, trigger: {} } }
) as typeof bareCombobox

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never
Element.prototype.animate ??= function () {
  return {
    finished: Promise.resolve(),
    onfinish: null,
    cancel() {},
    finish() {},
    pause() {},
    play() {},
    commitStyles() {},
  } as never
}

const mounts: { unmount: () => void }[] = []
afterEach(() => {
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  document.body.replaceChildren()
})

const items = `<list><item value="studio" label="Studio library">Studio library</item></list>`

async function project(
  markup: string,
  options: { presentation?: "sheet"; defaultOpen?: boolean } = {},
  before?: (view: ReturnType<typeof mount<typeof combobox>>) => void
) {
  const form = mount(
    field,
    { invalid: true },
    `<root><label>Project</label><description>Where the file goes.</description></root>`
  )
  const view = mount(combobox, options, `<root>${markup}</root>`)
  mounts.push(view, form)
  form.part("root")!.append(view.root)
  before?.(view)
  await view.settle()
  return {
    view,
    label: form.part("label")!,
    description: form.part("description")!,
  }
}

test("a field takes the trigger as its control when the input is in the popup", async () => {
  const { view, label, description } = await project(
    `<trigger>Studio library</trigger><content><input aria-label="Search projects" />${items}</content>`
  )
  const trigger = view.part("trigger")!
  expect(trigger.id).not.toBe("")
  expect(trigger.getAttribute("aria-labelledby")?.split(" ")).toEqual([
    label.id,
    trigger.id,
  ])
  expect(trigger.getAttribute("aria-describedby")).toBe(description.id)
  expect(trigger.getAttribute("aria-invalid")).toBe("true")
  await view.click(label)
  expect(document.activeElement).toBe(trigger)
  expect(view.state.open).toBe(false)
  await view.click(trigger)
  expect(view.state.open).toBe(true)
  const input = view.part("input")!
  expect(input.hasAttribute("aria-labelledby")).toBe(false)
  expect(input.getAttribute("aria-describedby") ?? "").not.toContain(
    description.id
  )
  expect(trigger.getAttribute("aria-labelledby")?.split(" ")).toContain(
    label.id
  )
})

test("the trigger's own aria-label names it in place of the field's label", async () => {
  const { view, description } = await project(
    `<trigger aria-label="Project: Studio library">Studio library</trigger><content><input aria-label="Search projects" />${items}</content>`
  )
  const trigger = view.part("trigger")!
  expect(trigger.getAttribute("aria-label")).toBe("Project: Studio library")
  expect(trigger.hasAttribute("aria-labelledby")).toBe(false)
  expect(trigger.getAttribute("aria-describedby")).toBe(description.id)
})

test("a field takes the input, not the trigger, when the input sits beside it", async () => {
  const { view, label } = await project(
    `<trigger aria-label="Show projects"></trigger><input /><content>${items}</content>`
  )
  const trigger = view.part("trigger")!
  const input = view.part("input")!
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
  expect(trigger.hasAttribute("aria-labelledby")).toBe(false)
  expect(trigger.hasAttribute("aria-invalid")).toBe(false)
})

test("a field keeps the input beside the trigger while a sheet that starts open holds it in its header", async () => {
  const { view, label } = await project(
    `<trigger aria-label="Show projects"></trigger><content><header><input /></header>${items}</content>`,
    { presentation: "sheet", defaultOpen: true },
    (mounted) => {
      const place = mounted.root.appendChild(document.createComment("input"))
      renderedAt(mounted.part("input")!, () => place)
    }
  )
  const trigger = view.part("trigger")!
  const input = view.part("input")!
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
  expect(trigger.hasAttribute("aria-labelledby")).toBe(false)
  expect(trigger.hasAttribute("aria-invalid")).toBe(false)
})
