import { expect, test } from "vitest"
import { definePrimitive } from "../src/foundation/kernel/primitive"

test("a followed option that sync copies, read by a listener that writes, settles", () => {
  type Options = { id: string; filters?: Record<string, string[]> }
  const table = definePrimitive({
    name: "filters",
    options: { filters: "value" },
    controlled: ["filters"],
    state: (options: Options) => ({
      filters: { ...options.filters },
      count: 0,
    }),
    sync: (options) =>
      options.filters === undefined ? {} : { filters: { ...options.filters } },
    api: ({ store, onDestroy }) => {
      let previous = store.get().filters
      onDestroy(
        store.subscribe(() => {
          const { filters } = store.get()
          if (filters === previous) {
            return
          }
          previous = filters
          store.set({ count: filters.status?.length ?? 0 })
        })
      )
      return {}
    },
    slots: (slot) => ({ root: slot({}) }),
  })
  const options = { id: "t", filters: { status: ["Paid"] } }
  const instance = table(options)
  instance.follow(() => options)
  instance.setOptions(options)
  expect(instance.get().count).toBe(1)
})
