import { expect, test } from "vitest"
import { agentTools } from "../src/page/agent/agent"

const described = (name: string) =>
  agentTools.find((tool) => tool.name === name)!.description

test("the tools' descriptions stay short, since a client re-reads them on every call", () => {
  const total = agentTools.reduce(
    (sum, tool) => sum + tool.description.length,
    0
  )
  expect(total).toBeLessThanOrEqual(2500)
})

test("act's example shows a step's shape, a confirm dialog answered in the same call, and the save last", () => {
  const example = described("act").match(/Example: (\{.*\})$/)?.[1]
  const { steps } = JSON.parse(example!)
  expect(steps[0]).toEqual({
    ref: "Display name",
    action: "setValue",
    args: ["Acme"],
  })
  expect(steps).toContainEqual({
    ref: "dialog",
    action: "press",
    args: ["Delete"],
  })
  expect(steps.at(-1)).toEqual({ ref: "Save", action: "press" })
})

test("act's description says what each action takes", () => {
  const act = described("act")
  expect(act).toMatch(/setValue with a value or an item's label \([^)]*tabs/)
  expect(act).toContain("setChecked with true or false")
  expect(act).toContain("press with a button's or menu item's text")
  expect(act).toMatch(/expect with the value, checked state or row text/)
  expect(act).toContain(
    '{ "ref": "Jane Doe", "action": "expect", "args": ["Admin"] }'
  )
})

test("act's description keeps the check before the save in the same call", () => {
  const act = described("act")
  expect(act).toContain("Does a whole task in one call, the save included")
  expect(act).toContain(
    "an expect before the save guards it, with no call of its own"
  )
})

test("act's description names places, and what needs a person", () => {
  const act = described("act")
  expect(act).toContain('"Billing > Auto renew"')
  expect(act).toContain(
    '"Needs a person" means the person must do or approve it'
  )
})
