// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { select as bareSelect } from "../src/components/select/select"
import { selectSearch } from "../src/components/select/select-parts"
import { mount } from "../src/testing/mount"

const select = Object.assign(
  (options: Parameters<typeof bareSelect>[0]) => {
    const instance = bareSelect(options)
    instance.use(selectSearch)
    return instance
  },
  bareSelect,
  { slots: { ...bareSelect.slots, list: {}, input: {} } }
) as typeof bareSelect

const mounts: { unmount: () => void }[] = []
afterEach(() => {
  mounts.splice(0).forEach((mounted) => mounted.unmount())
  document.body.replaceChildren()
})

const items = `<item value="apple">Apple</item><item value="banana">Banana</item>`

function mountSelect(content: string, attributes = "") {
  const view = mount(
    select,
    { defaultValue: "banana" },
    `<div><trigger aria-label="Fruit"><value /></trigger><content ${attributes}>${content}</content><button aria-label="After">After</button></div>`
  )
  mounts.push(view)
  return view
}

async function openWithKey(view: ReturnType<typeof mountSelect>) {
  view.part("trigger")!.focus()
  await view.keys("Enter")
  await view.settle()
  expect(view.state.open).toBe(true)
}

async function openWithTouch(view: ReturnType<typeof mountSelect>) {
  view.api.internal.show({ by: "touch" })
  await view.settle()
  expect(view.state.open).toBe(true)
}

const search = `<input aria-label="Search" /><list>${items}</list>`

test("without initialFocus, a key opens the list onto the selected item", async () => {
  const view = mountSelect(items)
  await openWithKey(view)
  expect(document.activeElement?.textContent).toBe("Banana")
})

test("initialFocus picks what a key open focuses instead of the selected item", async () => {
  const view = mountSelect(items, `initial-focus="content"`)
  await openWithKey(view)
  expect(document.activeElement).toBe(view.part("content"))
})

test("an item initialFocus picks is the one Enter chooses", async () => {
  const view = mountSelect(
    `<item value="apple" data-first="">Apple</item><item value="banana">Banana</item>`,
    `initial-focus="[data-first]"`
  )
  await openWithKey(view)
  expect(document.activeElement?.textContent).toBe("Apple")
  await view.keys("Enter")
  await view.settle()
  expect(view.state.open).toBe(false)
  expect(view.api.getValue()).toBe("apple")
})

test(`initialFocus "none" leaves focus on the trigger`, async () => {
  const view = mountSelect(items, `initial-focus="none"`)
  await openWithKey(view)
  expect(document.activeElement).toBe(view.part("trigger"))
})

test("without initialFocus, a touch open focuses the list itself, not the search field", async () => {
  const view = mountSelect(search)
  await openWithTouch(view)
  expect(document.activeElement).toBe(view.part("content"))
})

test("initialFocus sends a touch open to the search field", async () => {
  const view = mountSelect(search, `initial-focus="[aria-label=Search]"`)
  await openWithTouch(view)
  expect(document.activeElement).toBe(view.part("input"))
})

test("without finalFocus, Escape gives focus back to the trigger", async () => {
  const view = mountSelect(items)
  await openWithKey(view)
  await view.keys("Escape")
  await view.settle()
  expect(view.state.open).toBe(false)
  expect(document.activeElement).toBe(view.part("trigger"))
})

test("finalFocus picks where focus goes when the list closes", async () => {
  const view = mountSelect(items, `final-focus="[aria-label=After]"`)
  await openWithKey(view)
  await view.keys("Enter")
  await view.settle()
  expect(view.state.open).toBe(false)
  expect(view.api.getValue()).toBe("banana")
  expect(document.activeElement?.textContent).toBe("After")
})
