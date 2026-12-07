// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { command } from "../src/components/command/command"
import { select } from "../src/components/select/select"
import { tabs } from "../src/components/tabs/tabs"
import { bind } from "../src/foundation/kernel/part"
import { definePrimitive } from "../src/foundation/kernel/primitive"
import { createAgent } from "../src/page/agent/agent"
import { mount } from "../src/testing"

let cleanups: (() => void)[] = []

afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
  vi.useRealTimers()
})

function mountStepper(
  items: { value: number; label: string }[] = [
    { value: 1, label: "Account" },
    { value: 2, label: "Team" },
  ],
  { pending = false, fails = false } = {}
) {
  const stepper = definePrimitive({
    name: "stepper",
    state: () => ({ value: 1, pending: false }),
    api: ({ store }) => ({
      setValue: (value: number) => {
        if (fails) {
          throw new Error("The server is down.")
        }
        store.set({ value, pending })
      },
    }),
    slots: (slot) => ({ root: slot({}) }),
    agent: {
      actions: ["setValue"],
      items: () => items,
    },
  })
  const instance = stepper({ id: "signup" })
  const el = document.body.appendChild(document.createElement("div"))
  el.setAttribute("aria-label", "Signup")
  cleanups.push(bind(instance.part("root"), el), () => instance.destroy())
  return instance
}

function mountSelect(
  items: { value: unknown; label: string }[],
  defaultValue: unknown = null
) {
  const instance = select({ id: "project", items, defaultValue })
  const el = document.body.appendChild(document.createElement("button"))
  el.setAttribute("aria-label", "Project")
  cleanups.push(bind(instance.part("trigger"), el), () => instance.destroy())
  return instance
}

test("setValue names an item of a list that doesn't open, whose values are numbers, by its label", async () => {
  const instance = mountStepper()
  const outcome = await createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["Team"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(instance.get().value).toBe(2)
})

test("setValue with a number as text still sets that number on a list that doesn't open", async () => {
  const instance = mountStepper()
  await createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["2"] }],
  })
  expect(instance.get().value).toBe(2)
})

const warning =
  /^"2" is the value of "Website", which this step chose, and the label of the item with value 3\.$/

test("text that is one item's value and another item's label takes the value, with a warning", async () => {
  const instance = mountSelect([
    { value: "2", label: "Website" },
    { value: "3", label: "2" },
  ])
  const outcome = await createAgent().act({
    steps: [{ ref: "Project", action: "setValue", args: ["2"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toMatch(warning)
  expect(instance.get().value).toBe("2")
})

test("a number as text that is one item's value and another item's label takes the value, with a warning", async () => {
  const instance = mountSelect([
    { value: 2, label: "Website" },
    { value: 3, label: "2" },
  ])
  const outcome = await createAgent().act({
    steps: [{ ref: "Project", action: "setValue", args: ["2"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toMatch(warning)
  expect(instance.get().value).toBe(2)
})

test("a number the agent sends is a value, with no warning", async () => {
  const instance = mountSelect([
    { value: "2", label: "Website" },
    { value: "3", label: "2" },
  ])
  const outcome = await createAgent().act({
    steps: [{ ref: "Project", action: "setValue", args: [2] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toBeUndefined()
  expect(instance.get().value).toBe("2")
})

test("each value in a list that is another item's label takes the value, with a warning", async () => {
  const instance = select({
    id: "projects",
    multiple: true,
    items: [
      { value: "2", label: "Website" },
      { value: "3", label: "2" },
    ],
    defaultValue: [],
  })
  const el = document.body.appendChild(document.createElement("button"))
  el.setAttribute("aria-label", "Projects")
  cleanups.push(bind(instance.part("trigger"), el), () => instance.destroy())
  const outcome = await createAgent().act({
    steps: [{ ref: "Projects", action: "setValue", args: [["2"]] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toMatch(warning)
  expect(instance.get().value).toEqual(["2"])
})

test("a number as text whose item has it as its label too stays a number", async () => {
  const instance = mountStepper([
    { value: 1, label: "One" },
    { value: 2, label: "2" },
  ])
  await createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["2"] }],
  })
  expect(instance.get().value).toBe(2)
})

test("a label that starts with another item's number names its own item on a list that doesn't open", async () => {
  const instance = mountStepper([
    { value: 2, label: "Two" },
    { value: 5, label: "2 seats" },
  ])
  const outcome = await createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["2 seats"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toBeUndefined()
  expect(instance.get().value).toBe(5)
})

test("a label that starts with another item's number names its own item on a list that opens", async () => {
  const instance = mountSelect(
    [
      { value: 2, label: "Two" },
      { value: 5, label: "2 seats" },
    ],
    2
  )
  const outcome = await createAgent().act({
    steps: [{ ref: "Project", action: "setValue", args: ["2 seats"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toBeUndefined()
  expect(instance.get().value).toBe(5)
})

test("a numeral written another way is a label, not the value it reads as", async () => {
  const instance = mountStepper([
    { value: 7, label: "Seven" },
    { value: 12, label: "007" },
  ])
  const outcome = await createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["007"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toBeUndefined()
  expect(instance.get().value).toBe(12)
})

test("a step that fails keeps its warning in its error", async () => {
  mountStepper(
    [
      { value: 1, label: "One" },
      { value: 2, label: "Two" },
      { value: 3, label: "2" },
    ],
    { fails: true }
  )
  const outcome = await createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["2"] }],
  })
  expect(outcome.error?.message).toMatch(
    /The server is down\. "2" is the value of "Two", which this step chose, and the label of the item with value 3\.$/
  )
})

test("a number as text warns on a long list whose items its snapshot leaves out", async () => {
  const items = Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: index === 11 ? "2" : `Project ${index + 1}`,
  }))
  const instance = mountSelect(items, 1)
  const outcome = await createAgent().act({
    steps: [{ ref: "Project", action: "setValue", args: ["2"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].warning).toBe(
    '"2" is the value of "Project 2", which this step chose, and the label of the item with value 12.'
  )
  expect(instance.get().value).toBe(2)
})

test("a number as text on a closed list whose options render while it's open asks once, about the number", async () => {
  const options = [
    [1, "Website"],
    [2, "Mobile app"],
  ] as const
  const content = document.body.appendChild(document.createElement("div"))
  const unbinds: (() => void)[] = []
  const instance: ReturnType<typeof select> = select({
    id: "project",
    defaultValue: 1,
    onOpenChange: (open) => {
      unbinds.splice(0).forEach((unbind) => unbind())
      content.replaceChildren()
      for (const [value, label] of open ? options : []) {
        const item = content.appendChild(document.createElement("div"))
        item.textContent = label
        unbinds.push(bind(instance.part("item", { value }), item))
      }
    },
  })
  const trigger = document.body.appendChild(document.createElement("button"))
  trigger.setAttribute("aria-label", "Project")
  cleanups.push(bind(instance.part("trigger"), trigger), () => {
    unbinds.forEach((unbind) => unbind())
    instance.destroy()
  })
  const asked: unknown[] = []
  const outcome = await createAgent({
    allow: (step) => {
      asked.push(step.args)
      return true
    },
  }).act({
    steps: [{ ref: "Project", action: "setValue", args: ["2"] }],
  })
  expect(outcome.ok, outcome.error?.message).toBe(true)
  expect(asked).toEqual([[2]])
  expect(instance.get()).toMatchObject({ value: 2, open: false })
})

test("a step still running keeps its warning", async () => {
  vi.useFakeTimers()
  const instance = mountStepper(
    [
      { value: 1, label: "One" },
      { value: 2, label: "Two" },
      { value: 3, label: "2" },
    ],
    { pending: true }
  )
  const outcome = createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["2"] }],
  })
  await vi.advanceTimersByTimeAsync(16000)
  const { steps } = await outcome
  expect(steps[0].result).toBe("setValue is still running.")
  expect(steps[0].warning).toBe(
    '"2" is the value of "Two", which this step chose, and the label of the item with value 3.'
  )
  expect(instance.get().value).toBe(2)
})

test("text that names no item of a list that doesn't open still takes a number", async () => {
  const instance = mountStepper()
  const outcome = await createAgent().act({
    steps: [{ ref: "Signup", action: "setValue", args: ["Billing"] }],
  })
  expect(outcome.error?.message).toMatch(/^stepper c\d+ takes a number\.$/)
  expect(instance.get().value).toBe(1)
})

test("search text that is one item's value and another item's label is searched for", async () => {
  const mounted = mount(
    command,
    {
      items: [
        { value: "2", label: "Website" },
        { value: "3", label: "2" },
      ],
    },
    `<root><input aria-label="Search commands"><list><item value="2">Website</item><item value="3">2</item></list></root>`
  )
  cleanups.push(() => mounted.unmount())
  const outcome = await createAgent().act({
    steps: [{ ref: "Search commands", action: "setQuery", args: ["2"] }],
  })
  expect(outcome.ok).toBe(true)
})

test("a press of a tab by its label works when its value is another tab's label", async () => {
  const mounted = mount(
    tabs,
    { defaultValue: "account" },
    `<root><list aria-label="Settings"><tab value="billing">Account</tab><tab value="account">Billing</tab></list></root>`
  )
  cleanups.push(() => mounted.unmount())
  const outcome = await createAgent().act({
    steps: [{ ref: "Settings", action: "press", args: ["Account"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(mounted.state.value).toBe("billing")
})

test("a run with no command runs the highlighted one when its value is another command's label", async () => {
  const onAction = vi.fn()
  const mounted = mount(
    command,
    {
      items: [
        { value: "2", label: "Website" },
        { value: "3", label: "2" },
      ],
      onAction,
    },
    `<root><input aria-label="Search commands"><list><item value="2">Website</item><item value="3">2</item></list></root>`
  )
  cleanups.push(() => mounted.unmount())
  mounted.api.setValue("2")
  const outcome = await createAgent().act({
    steps: [{ ref: "Search commands", action: "run" }],
  })
  expect(outcome.ok).toBe(true)
  expect(onAction.mock.calls[0][0]).toBe("2")
})
