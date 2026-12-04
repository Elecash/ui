// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { Tree, TreeItem, TreeItemLabel, type TreeItemData } from "../src/tree"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
Element.prototype.scrollIntoView ??= function () {}

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const items: TreeItemData[] = [
  { value: "a", label: "a" },
  { value: "b", label: "b" },
  { value: "c", label: "c" },
]

async function mount(node: React.ReactNode) {
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  await React.act(async () => root!.render(node))
  return container
}

function press(key: string) {
  return React.act(async () => {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
    )
  })
}

function rows(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>('[role="treeitem"]')]
}

function Windowed() {
  const [shown, setShown] = React.useState(["a"])
  return (
    <Tree
      aria-label="Files"
      items={items}
      onHighlight={(value) =>
        setShown((all) => (all.includes(value) ? all : [...all, value]))
      }
    >
      {items
        .filter((item) => shown.includes(item.value))
        .map((item) => (
          <TreeItem key={item.value} value={item.value}>
            <TreeItemLabel>{item.label}</TreeItemLabel>
          </TreeItem>
        ))}
    </Tree>
  )
}

test("a row that mounts and takes focus keeps it through StrictMode's remount", async () => {
  const container = await mount(
    <React.StrictMode>
      <Windowed />
    </React.StrictMode>
  )
  await React.act(async () => rows(container)[0].focus())
  await press("End")
  const last = rows(container).at(-1)!
  expect(last.textContent).toBe("c")
  expect(document.activeElement).toBe(last)
  expect(last.tabIndex).toBe(0)
})

test("the focused row keeps focus and the tab stop when its value changes", async () => {
  let rename!: (value: string) => void
  function Rename() {
    const [value, setValue] = React.useState("b")
    rename = setValue
    return (
      <Tree aria-label="Files">
        <TreeItem value="a">
          <TreeItemLabel>a</TreeItemLabel>
        </TreeItem>
        <TreeItem key="b" value={value}>
          <TreeItemLabel>{value}</TreeItemLabel>
        </TreeItem>
        <TreeItem value="c">
          <TreeItemLabel>c</TreeItemLabel>
        </TreeItem>
      </Tree>
    )
  }
  const container = await mount(<Rename />)
  const [, row] = rows(container)
  await React.act(async () => row.focus())
  await React.act(async () => rename("b2"))
  expect(document.activeElement).toBe(row)
  expect(rows(container).map((item) => item.tabIndex)).toEqual([-1, 0, -1])
  await press("ArrowDown")
  expect(document.activeElement?.textContent).toBe("c")
})
