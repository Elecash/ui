// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createRovingFocus } from "../src/foundation/focus/roving-focus"
import { createStore } from "../src/foundation/kernel/store"

afterEach(() => document.body.replaceChildren())

const later = () => new Promise((resolve) => setTimeout(resolve, 20))

function list() {
  const store = createStore({ focused: null as string | null }, [])
  const reveal = vi.fn()
  const cleanups: (() => void)[] = []
  const roving = createRovingFocus<{ focused: string | null }>(
    { store, onDestroy: (cleanup) => cleanups.push(cleanup) },
    {
      slot: "row",
      key: "focused",
      reveal,
      move: (event, { from }) =>
        event.key === "ArrowDown"
          ? String(Number(from.key) + 1)
          : event.key === "Home"
            ? from.key
            : undefined,
    }
  )
  const add = (itemKey: string) => {
    const el = document.body.appendChild(document.createElement("div"))
    el.tabIndex = -1
    roving.bind(el, { key: itemKey, props: {} })
    return el
  }
  const press = (el: HTMLElement, key = "ArrowDown") =>
    roving.keydown(new KeyboardEvent("keydown", { key }), el)
  const destroy = () => cleanups.forEach((cleanup) => cleanup())
  return { store, roving, reveal, add, press, destroy }
}

test("a move to a row that renders after a later task keeps a tab stop meanwhile and focuses the row once it binds", async () => {
  const { store, add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  await later()
  expect(store.get().focused).toBe("4")
  const next = add("5")
  await later()
  expect(document.activeElement).toBe(next)
  expect(store.get().focused).toBe("5")
})

test("reveal runs with the key of a row that isn't rendered", () => {
  const { reveal, add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  expect(reveal).toHaveBeenCalledWith("5")
})

test("focus leaving while a move waits gives the stop back to the row it left", async () => {
  const { store, add, press } = list()
  const row = add("4")
  const outside = document.body.appendChild(document.createElement("button"))
  row.focus()
  press(row)
  outside.focus()
  await later()
  expect(store.get().focused).toBe("4")
  add("5")
  await later()
  expect(document.activeElement).toBe(outside)
})

test("focus leaving a row for the page while a move waits gives the move up", async () => {
  const { store, add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  await later()
  row.blur()
  await later()
  expect(store.get().focused).toBe("4")
  add("5")
  await later()
  expect(document.activeElement).toBe(document.body)
})

test("a row the move's own render blurs and keeps still hands focus to the row it waits for", async () => {
  const { store, add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  // The render comes a microtask later. Moving the row blurs it and keeps it in the page.
  await Promise.resolve()
  row.blur()
  const next = add("5")
  await later()
  expect(document.activeElement).toBe(next)
  expect(store.get().focused).toBe("5")
})

test("a newer key press that stays on the row gives a waiting move up", async () => {
  const { store, add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  press(row, "Home")
  add("5")
  await later()
  expect(document.activeElement).toBe(row)
  expect(store.get().focused).toBe("4")
})

test("focus() while a move waits gives the move up", async () => {
  const { roving, add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  roving.focus("4")
  add("5")
  await later()
  expect(document.activeElement).toBe(row)
})

test("focus landing on another row while a move waits keeps the stop there", async () => {
  const { store, add, press } = list()
  const other = add("3")
  const row = add("4")
  row.focus()
  press(row)
  other.focus()
  add("5")
  await later()
  expect(document.activeElement).toBe(other)
  expect(store.get().focused).toBe("3")
})

test("a press on the page after the row focus left is removed gives the move up", async () => {
  const { add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  row.remove()
  document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
  add("5")
  await later()
  expect(document.activeElement).toBe(document.body)
})

test("a key pressed on the page after the row focus left is removed gives the move up", async () => {
  const { add, press } = list()
  const row = add("4")
  row.focus()
  press(row)
  row.remove()
  document.body.dispatchEvent(
    new KeyboardEvent("keydown", { key: "PageDown", bubbles: true })
  )
  add("5")
  await later()
  expect(document.activeElement).toBe(document.body)
})

test("a group destroyed while a move waits leaves focus alone", async () => {
  const { add, press, destroy } = list()
  const row = add("4")
  row.focus()
  press(row)
  destroy()
  add("5")
  await later()
  expect(document.activeElement).toBe(row)
})

test("the row focus was on, rendered again as a new element while a move waits, takes focus back", async () => {
  const { roving, add, press } = list()
  const old = document.body.appendChild(document.createElement("div"))
  old.tabIndex = -1
  const unbind = roving.bind(old, { key: "4", props: {} })
  old.focus()
  press(old)
  await later()
  old.remove()
  unbind()
  const again = add("4")
  await later()
  expect(document.activeElement).toBe(again)
  add("5")
  await later()
  expect(document.activeElement).toBe(again)
})
