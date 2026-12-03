import { expect, test, vi } from "vitest"
import {
  createTabsController,
  tabs,
  type TabsOptions,
} from "../src/components/tabs/tabs"
import { attrs, partState, press } from "../src/foundation/kernel/part"
import { kept } from "./kept"

// The primitive itself is typed for text. Renderers type the value from what they're given.
const numbered = tabs as unknown as (
  options: TabsOptions<number> & { id: string }
) => ReturnType<typeof tabs>

function mount(options: Omit<TabsOptions<number>, "id">) {
  const instance = kept(numbered({ id: "t", ...options }))
  const tab = (value: number) =>
    instance.part("tab", { value } as unknown as { value: string })
  ;[1, 2, 3].forEach(tab)
  return { instance, tab }
}

test("tabs valued with numbers are selected by number, and the app hears numbers", () => {
  const onValueChange = vi.fn()
  const controller = createTabsController<number>()
  const { instance, tab } = mount({
    defaultValue: 2,
    onValueChange,
    controller,
  })
  expect(attrs(tab(2))["aria-selected"]).toBe("true")
  expect(controller.getValue()).toBe(2)
  press(tab(3))?.()
  expect(onValueChange).toHaveBeenLastCalledWith(3, expect.anything())
  expect(controller.getValue()).toBe(3)
  controller.select(1)
  expect(onValueChange).toHaveBeenLastCalledWith(1, expect.anything())
  expect(partState(instance.part("root")).value).toBe(1)
})

test("a controlled number value selects its tab, and a change asks with a number", () => {
  const onValueChange = vi.fn()
  const { instance, tab } = mount({ value: 1, onValueChange })
  expect(attrs(tab(1))["aria-selected"]).toBe("true")
  press(tab(2))?.()
  expect(onValueChange).toHaveBeenLastCalledWith(2, expect.anything())
  expect(attrs(tab(1))["aria-selected"]).toBe("true")
  instance.setOptions({ id: "t", value: 2, onValueChange } as never)
  expect(attrs(tab(2))["aria-selected"]).toBe("true")
})

test("the root's state and the controller give numbers before any tab has rendered, as on the server", () => {
  const controller = createTabsController<number>()
  const instance = kept(numbered({ id: "t", defaultValue: 2, controller }))
  expect(partState(instance.part("root")).value).toBe(2)
  expect(controller.getValue()).toBe(2)
  const controlled = numbered({ id: "c", value: 5 })
  expect(partState(controlled.part("root")).value).toBe(5)
})

test("selecting by number a tab that hasn't rendered asks with that number", () => {
  const onValueChange = vi.fn()
  const controller = createTabsController<number>()
  kept(numbered({ id: "t", defaultValue: 1, onValueChange, controller }))
  controller.select(3)
  expect(onValueChange).toHaveBeenLastCalledWith(3, expect.anything())
  expect(controller.getValue()).toBe(3)
})

test("a number and the same digits as text are the same tab", () => {
  const instance = kept(tabs({ id: "t", defaultValue: "2" }))
  const tab = instance.part("tab", { value: 2 } as unknown as { value: string })
  expect(attrs(tab)["aria-selected"]).toBe("true")
  expect(attrs(tab).id).toBe(attrs(instance.part("tab", { value: "2" })).id)
})

test("tabs valued with text still hear text", () => {
  const onValueChange = vi.fn()
  const instance = kept(tabs({ id: "t", defaultValue: "a", onValueChange }))
  instance.part("tab", { value: "a" })
  press(instance.part("tab", { value: "b" }))?.()
  expect(onValueChange).toHaveBeenLastCalledWith("b", expect.anything())
  expect(instance.api.getValue()).toBe("b")
})
