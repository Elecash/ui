// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest"
import { checkbox } from "../src/components/checkbox/checkbox"
import { checkboxGroup } from "../src/components/checkbox/checkbox-group"
import { toggle } from "../src/components/toggle/toggle"
import { toggleGroup } from "../src/components/toggle/toggle-group"
import { attrs, bind } from "../src/foundation/kernel/part"
import { createAgent } from "../src/page/agent/agent"

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
})

function createGroup(
  kind: "checkbox" | "toggle" | "single toggle",
  value: string[]
) {
  const options = { id: "choices", defaultValue: value }
  if (kind === "checkbox") {
    const group = checkboxGroup(options)
    return {
      group,
      part: group.part("group"),
      item(options: { id: string; value: string; disabled: boolean }) {
        const instance = checkbox({ ...options, group: () => group.api })
        return { instance, part: instance.part("root") }
      },
    }
  }
  const group = toggleGroup({
    ...options,
    multiple: kind === "toggle",
    deselectable: kind !== "single toggle",
  })
  return {
    group,
    part: group.part("group"),
    item(options: { id: string; value: string; disabled: boolean }) {
      const instance = toggle({ ...options, group: () => group.api })
      return { instance, part: instance.part("root") }
    },
  }
}

function mountGroup(
  kind: "checkbox" | "toggle" | "single toggle",
  value: string[],
  secret = true,
  disabled = true
) {
  const root = document.body.appendChild(document.createElement("div"))
  root.setAttribute("aria-label", "Choices")
  if (secret) {
    root.setAttribute("data-agent-secret", "")
  }
  const { group, part, item } = createGroup(kind, value)
  cleanups.push(bind(part, root), () => group.destroy())
  for (const value of ["private-key", "public-key"]) {
    const { instance, part } = item({
      id: value,
      value,
      disabled: disabled && value === "private-key",
    })
    const el = root.appendChild(document.createElement("button"))
    el.textContent = value === "private-key" ? "Private label" : "Public label"
    for (const [name, value] of Object.entries(attrs(part))) {
      if (value !== undefined) {
        el.setAttribute(name, String(value))
      }
    }
    cleanups.push(bind(part, el), () => instance.destroy())
  }
  return group
}

describe.each(["checkbox", "toggle", "single toggle"] as const)(
  "%s group",
  (kind) => {
    test("an empty replacement never names a held disabled selection", async () => {
      const group = mountGroup(kind, ["private-key"])
      const outcome = await createAgent().act({
        steps: [{ ref: "Choices", action: "setValue", args: [[]] }],
      })
      expect(outcome.ok).toBe(false)
      expect(outcome.error?.message).not.toContain("private-key")
      expect(outcome.error?.message).not.toContain("Private label")
      expect(group.get().value).toEqual(["private-key"])
    })

    test("a secret replacement rechecks items disabled during authorization", async () => {
      const group = mountGroup(kind, ["public-key"], true, false)
      const agent = createAgent({
        allow: () => {
          document
            .querySelector("button")!
            .setAttribute("aria-disabled", "true")
          return true
        },
      })
      const outcome = await agent.act({
        steps: [{ ref: "Choices", action: "setValue", args: [["public-key"]] }],
      })
      expect(outcome.ok).toBe(false)
      expect(outcome.error?.message).toContain("has a disabled item")
      expect(group.get().value).toEqual(["public-key"])
    })

    test("a non-secret replacement keeps the disabled-release behavior", async () => {
      const group = mountGroup(kind, ["private-key"], false)
      const outcome = await createAgent().act({
        steps: [{ ref: "Choices", action: "setValue", args: [[]] }],
      })
      expect(outcome.ok).toBe(false)
      expect(outcome.error?.message).toContain(
        kind === "single toggle"
          ? "keeps one toggle pressed"
          : "is disabled now"
      )
      expect(group.get().value).toEqual(["private-key"])
    })

    test.each([true, false])(
      "secret replacements reveal no selection when allow returns %s",
      async (allowed) => {
        const allow = vi.fn(() => allowed)
        const agent = createAgent({ allow })
        const group = mountGroup(kind, [])
        const { ref } = agent
          .snapshot()
          .find((entry) => entry.label === "Choices")!
        for (const requested of [[], ["public-key"], ["private-key"]]) {
          const messages: (string | undefined)[] = []
          for (const held of [[], ["private-key"], ["public-key"]]) {
            group.api.setValue(held)
            allow.mockClear()
            const outcome = await agent.act({
              steps: [{ ref, action: "setValue", args: [requested] }],
            })
            expect(outcome.ok).toBe(false)
            expect(group.get().value).toEqual(held)
            messages.push(outcome.error?.message)
            expect(outcome.error?.message).not.toContain("Private label")
            expect(outcome.error?.message).not.toContain("private-key")
          }
          expect(new Set(messages).size).toBe(1)
        }
      }
    )

    test("secret groups with enabled items can still replace their selection", async () => {
      const group = mountGroup(kind, ["private-key"], true, false)
      const outcome = await createAgent().act({
        steps: [{ ref: "Choices", action: "setValue", args: [["public-key"]] }],
      })
      expect(outcome.ok, outcome.error?.message).toBe(true)
      expect(group.get().value).toEqual(["public-key"])
    })
  }
)

test("a secret single toggle's empty replacement doesn't reveal whether it holds a value", async () => {
  const group = mountGroup("single toggle", [], true, false)
  const agent = createAgent()
  const messages: (string | undefined)[] = []
  for (const held of [[], ["private-key"]]) {
    group.api.setValue(held)
    const outcome = await agent.act({
      steps: [{ ref: "Choices", action: "setValue", args: [[]] }],
    })
    expect(outcome.ok).toBe(false)
    expect(group.get().value).toEqual(held)
    messages.push(outcome.error?.message)
  }
  expect(new Set(messages).size).toBe(1)
})
