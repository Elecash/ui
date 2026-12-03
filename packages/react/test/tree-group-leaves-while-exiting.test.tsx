// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemLabel,
  type TreeItemData,
} from "../src/tree"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const exit = {
  pending: true,
  startTime: null,
  timeline: null,
  effect: null,
  finished: new Promise(() => {}),
} as unknown as Animation
Element.prototype.getAnimations = function (this: Element) {
  return this.hasAttribute("data-ending-style") ? [exit] : []
}

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const files: TreeItemData[] = [
  { value: "docs", label: "docs", children: [{ value: "a", label: "a.md" }] },
]

function Example(props: { items: TreeItemData[]; expanded: string[] }) {
  return (
    <Tree aria-label="Files" items={props.items} expanded={props.expanded}>
      {props.items.map((item) => (
        <TreeItem key={item.value} value={item.value}>
          <TreeItemLabel>{item.label}</TreeItemLabel>
          <TreeGroup>
            {item.children?.map((child) => (
              <TreeItem key={child.value} value={child.value}>
                <TreeItemLabel>{child.label}</TreeItemLabel>
              </TreeItem>
            ))}
          </TreeGroup>
        </TreeItem>
      ))}
    </Tree>
  )
}

test("a group that leaves the page during its exit doesn't come back with its item", async () => {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  const render = (items: TreeItemData[], expanded: string[]) =>
    React.act(async () =>
      root!.render(<Example items={items} expanded={expanded} />)
    )
  await render(files, ["docs"])
  await render(files, [])
  expect(document.querySelector('[role="group"]')).not.toBeNull()
  await render([], [])
  await render(files, [])
  expect(document.querySelectorAll('[role="treeitem"]')).toHaveLength(1)
  expect(document.querySelector('[role="group"]')).toBeNull()
})
