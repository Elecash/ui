// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { createAgent } from "../src/agent"
import { Tree, TreeItem, TreeItemCheckbox, TreeItemLabel } from "../src/tree"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const passes = [
  { value: "bloom", label: "Bloom" },
  { value: "grain", label: "Grain" },
]

async function run(args: unknown[]) {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root!.render(
      <Tree
        aria-label="Passes"
        items={passes}
        checkable
        mode="none"
        defaultChecked={["bloom", "grain"]}
      >
        {passes.map((pass) => (
          <TreeItem key={pass.value} value={pass.value}>
            <TreeItemLabel>
              <TreeItemCheckbox />
              {pass.label}
            </TreeItemLabel>
          </TreeItem>
        ))}
      </Tree>
    )
  )
  const agent = createAgent()
  let result: Awaited<ReturnType<typeof agent.act>> | undefined
  await React.act(async () => {
    result = await agent.act({
      steps: [{ ref: "Passes", action: "setChecked", args }],
    })
  })
  const checked = agent
    .snapshot()
    .find((entry) => entry.label === "Passes")?.checked
  return { result: result!, checked }
}

test("an agent's setChecked refuses an item followed by another argument", async () => {
  const { result, checked } = await run(["Bloom", false])
  expect(result.ok).toBe(false)
  expect(JSON.stringify(result)).toContain(
    "takes one argument, a list of items, not 2"
  )
  expect(checked).toEqual(["bloom", "grain"])
})

test("an agent's setChecked still reads one item as a list of one", async () => {
  const { result, checked } = await run(["Bloom"])
  expect(result.ok).toBe(true)
  expect(checked).toEqual(["bloom"])
})
