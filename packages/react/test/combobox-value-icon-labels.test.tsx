// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIcon,
  ComboboxList,
  ComboboxValueIcon,
} from "../src/combobox"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []

const tasks = [
  { value: "photo", label: "Shelf photo", icon: "camera" },
  { value: "price", label: "Price check", icon: "tag" },
]

const labelOf = (value: string) =>
  tasks.find((task) => task.value === value)?.label ?? value

function Task({ value, items }: { value: string | null; items?: boolean }) {
  return (
    <Combobox
      value={value}
      items={items ? tasks.map((task) => task.value) : undefined}
      itemToLabel={items ? undefined : labelOf}
    >
      <ComboboxValueIcon />
      <ComboboxInput aria-label="Task" />
      <ComboboxContent>
        <ComboboxList>
          {tasks.map((task) => (
            <ComboboxItem
              key={task.value}
              value={task.value}
              label={task.label}
            >
              <ComboboxItemIcon>
                <svg data-icon={task.icon} />
              </ComboboxItemIcon>
              {task.label}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

async function render(values: (string | null)[], items?: boolean) {
  const container = document.body.appendChild(document.createElement("div"))
  const root = createRoot(container)
  for (const value of values) {
    await act(async () => root.render(<Task value={value} items={items} />))
  }
  const icon = container
    .querySelector('[data-slot="combobox-value-icon"] [data-icon]')
    ?.getAttribute("data-icon")
  await act(async () => root.unmount())
  container.remove()
  return icon
}

test("a combobox with itemToLabel shows its value's icon before it opens", async () => {
  expect(await render(["price"])).toBe("tag")
})

test("a combobox with itemToLabel shows the icon of a value given while closed", async () => {
  expect(await render([null, "photo"])).toBe("camera")
})

test("a combobox with items on its root shows its value's icon before it opens", async () => {
  expect(await render(["price"], true)).toBe("tag")
})
