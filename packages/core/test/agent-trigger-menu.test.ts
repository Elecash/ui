// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { triggerMenu } from "../src/components/trigger-menu/trigger-menu"
import { bind } from "../src/foundation/kernel/part"
import { createAgent } from "../src/page/agent/agent"

let cleanups: (() => void)[] = []

afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
})

function mountMessage(options: { open?: boolean } = {}) {
  const onSelect = vi.fn()
  const instance = triggerMenu({
    id: "commands",
    triggers: [
      {
        char: "/",
        boundary: "start",
        items: [{ value: "translate", label: "translate" }],
      },
    ],
    onSelect,
    ...options,
  })
  const field = document.body.appendChild(document.createElement("textarea"))
  field.setAttribute("aria-label", "Message")
  cleanups.push(bind(instance.part("input"), field), () => instance.destroy())
  return { field, onSelect, instance }
}

test("an agent opens the menu and chooses an item as a person would", async () => {
  const { field, onSelect } = mountMessage()
  const outcome = await createAgent().act({
    steps: [
      { ref: "Message", action: "open" },
      { ref: "Message", action: "choose", args: ["translate"] },
    ],
  })
  expect(outcome.ok).toBe(true)
  expect(field.value).toBe("/translate ")
  expect(onSelect).toHaveBeenCalledTimes(1)
})

test("choose with no menu open fails the step", async () => {
  const { field } = mountMessage()
  const outcome = await createAgent().act({
    steps: [{ ref: "Message", action: "choose", args: ["translate"] }],
  })
  expect(outcome.ok).toBe(false)
  expect(field.value).toBe("")
})

test("insert into a field that never had focus writes there", async () => {
  const { field } = mountMessage()
  const outcome = await createAgent().act({
    steps: [{ ref: "Message", action: "insert", args: ["Hello"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(field.value).toBe("Hello")
})

test("choose while the menu is kept closed over a match chooses nothing", () => {
  const { field, onSelect, instance } = mountMessage({ open: false })
  void instance.api.open()
  expect(instance.api.getMatch()).not.toBeNull()
  expect(instance.get().open).toBe(false)
  expect(instance.api.choose("translate")).toBe(false)
  expect(field.value).toBe("/")
  expect(onSelect).not.toHaveBeenCalled()
})

async function chooseModel() {
  const onSelect = vi.fn()
  const instance = triggerMenu({
    id: "commands",
    triggers: [
      {
        char: "/",
        boundary: "start",
        items: [
          {
            value: "model",
            label: "model",
            arguments: [
              {
                name: "name",
                required: true,
                items: [
                  { value: "wipe", label: "wipe" },
                  { value: "fast", label: "fast" },
                ],
              },
            ],
          },
        ],
      },
    ],
    onSelect,
  })
  const field = document.body.appendChild(document.createElement("textarea"))
  field.setAttribute("aria-label", "Message")
  cleanups.push(bind(instance.part("input"), field), () => instance.destroy())
  const agent = createAgent()
  const outcome = await agent.act({
    steps: [
      { ref: "Message", action: "open" },
      { ref: "Message", action: "choose", args: ["model"] },
    ],
  })
  expect(outcome.ok).toBe(true)
  for (const value of ["wipe", "fast"]) {
    const el = document.body.appendChild(document.createElement("div"))
    if (value === "wipe") {
      el.setAttribute("data-agent-confirm", "Erases the workspace.")
    }
    cleanups.push(bind(instance.part("item", { value }), el))
  }
  instance.api.internal.listbox.highlight("wipe")
  return { agent, field, onSelect, instance }
}

test("choose commits the argument it names, not the highlighted one", async () => {
  const { agent, field, onSelect, instance } = await chooseModel()
  expect(instance.get().highlighted).toBe("wipe")
  const outcome = await agent.act({
    steps: [{ ref: "Message", action: "choose", args: ["fast"] }],
  })
  expect(outcome.ok).toBe(true)
  expect(field.value).toBe("/model fast ")
  expect(onSelect).toHaveBeenCalledTimes(1)
  expect(onSelect).toHaveBeenCalledWith(
    "model",
    expect.objectContaining({ arguments: { name: "fast" } })
  )
})

test("choosing a marked argument needs a person", async () => {
  const { agent, onSelect } = await chooseModel()
  const outcome = await agent.act({
    steps: [{ ref: "Message", action: "choose", args: ["wipe"] }],
  })
  expect(outcome.error?.message).toMatch(
    /^Needs a person: "Erases the workspace\."/
  )
  expect(onSelect).not.toHaveBeenCalled()
})
