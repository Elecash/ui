// @vitest-environment jsdom
import { beforeAll, expect, test } from "vitest"
import { createAgent } from "../src/agent"
import { defineToggleGroupElements } from "../src/toggle"

;(Element.prototype as { getAnimations?: () => Animation[] }).getAnimations ??=
  () => []

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))

type Group = HTMLElement & { value: unknown }

const toggles = ["indoor", "patio", "bar"]
  .map(
    (value) =>
      `<ui-toggle value="${value}"><button>${value}</button></ui-toggle>`
  )
  .join("")

const pressed = (group: Group) =>
  [...group.querySelectorAll('button[aria-pressed="true"]')].map(
    (button) => button.textContent
  )

beforeAll(() => defineToggleGroupElements())

test("text set before the element connects is a list from the start", async () => {
  const group = document.createElement("ui-toggle-group") as Group
  group.innerHTML = toggles
  group.value = "indoor"
  expect(group.value).toEqual(["indoor"])
  document.body.replaceChildren(group)
  await wait()
  expect(group.value).toEqual(["indoor"])
  expect(pressed(group)).toEqual(["indoor"])
})

test("text set on a connected element is a list, split at its commas", async () => {
  document.body.innerHTML = `<ui-toggle-group multiple>${toggles}</ui-toggle-group>`
  await wait()
  const group = document.body.firstElementChild as Group
  group.value = "indoor, patio"
  await wait()
  expect(group.value).toEqual(["indoor", "patio"])
  expect(pressed(group)).toEqual(["indoor", "patio"])
})

test("an agent sets one value on a group given text before it upgraded", async () => {
  const agent = createAgent()
  const template = document.createElement("template")
  template.innerHTML = `<ui-toggle-group aria-label="Seating">${toggles}</ui-toggle-group>`
  const group = template.content.firstElementChild as Group
  group.value = "indoor"
  document.body.replaceChildren(group)
  await wait()
  const outcome = await agent.act({
    steps: [{ ref: "Seating", action: "setValue", args: ["patio"] }],
  })
  expect(outcome.ok, outcome.error?.message).toBe(true)
  expect(group.value).toEqual(["patio"])
  expect(pressed(group)).toEqual(["patio"])
})
