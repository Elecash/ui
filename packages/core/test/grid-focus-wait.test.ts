// @vitest-environment jsdom
// A virtualized grid's move to a row that isn't rendered yet waits for it only
// while focus stays put.
import { afterEach, expect, test, vi } from "vitest"
import { createGridFocus, type GridCell } from "../src/index"

afterEach(() => document.body.replaceChildren())

const settle = () => new Promise((resolve) => setTimeout(resolve))

function grid() {
  let state = { active: null as GridCell | null }
  const cleanups: (() => void)[] = []
  const context = {
    onDestroy: (cleanup: () => void) => cleanups.push(cleanup),
    store: {
      get: () => state,
      set: (patch: Partial<typeof state>) => (state = { ...state, ...patch }),
    },
    options: () => ({}),
    parts: () => [],
  }
  const focus = createGridFocus(context as never, {
    key: "active",
    rows: () => 100,
    cols: () => 1,
  })
  const cell = (row: number) => {
    const el = document.body.appendChild(document.createElement("div"))
    el.tabIndex = -1
    focus.bind(el, { row, col: 0 })
    return el
  }
  const destroy = () => cleanups.forEach((cleanup) => cleanup())
  return { focus, cell, destroy }
}

test("a row that renders later takes focus while focus stays where the move left it", async () => {
  const { focus, cell } = grid()
  cell(4).focus()
  focus.focus({ row: 9, col: 0 })
  const row = cell(9)
  await settle()
  expect(document.activeElement).toBe(row)
})

test("focus going elsewhere before the row renders gives the move up", async () => {
  const { focus, cell } = grid()
  const search = document.body.appendChild(document.createElement("input"))
  cell(4).focus()
  focus.focus({ row: 9, col: 0 })
  search.focus()
  cell(9)
  await settle()
  expect(document.activeElement).toBe(search)
})

test("a press on the page before the row renders gives the move up", async () => {
  const { focus, cell } = grid()
  const row = cell(4)
  row.focus()
  focus.focus({ row: 9, col: 0 })
  row.remove()
  document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
  cell(9)
  await settle()
  expect(document.activeElement).toBe(document.body)
})

test("a key pressed on the page before the row renders gives the move up", async () => {
  const { focus, cell } = grid()
  const row = cell(4)
  row.focus()
  focus.focus({ row: 9, col: 0 })
  row.remove()
  document.body.dispatchEvent(
    new KeyboardEvent("keydown", { key: "PageDown", bubbles: true })
  )
  cell(9)
  await settle()
  expect(document.activeElement).toBe(document.body)
})

test("a newer move to a rendered row gives the waiting one up", async () => {
  const { focus, cell } = grid()
  cell(4).focus()
  const near = cell(5)
  focus.focus({ row: 9, col: 0 })
  focus.focus({ row: 5, col: 0 })
  cell(9)
  await settle()
  expect(document.activeElement).toBe(near)
})

test("a move given up puts the tab stop back on the cell it left", async () => {
  const { focus, cell } = grid()
  const search = document.body.appendChild(document.createElement("input"))
  cell(4)
  focus.focus({ row: 4, col: 0 })
  focus.focus({ row: 9, col: 0 })
  search.focus()
  expect(focus.active()).toEqual({ row: 4, col: 0 })
  cell(9)
  await settle()
  expect(document.activeElement).toBe(search)
})

test("arrows pressed while a row waits keep moving past it", () => {
  const { focus, cell } = grid()
  const row = cell(4)
  row.addEventListener("keydown", (event) => focus.keydown(event))
  focus.focus({ row: 4, col: 0 })
  focus.focus({ row: 5, col: 0 })
  row.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    })
  )
  expect(focus.active()).toEqual({ row: 6, col: 0 })
})

test("a grid destroyed while a move waits stops listening and leaves focus alone", async () => {
  const { focus, cell, destroy } = grid()
  const row = cell(4)
  row.focus()
  const removed = vi.spyOn(document, "removeEventListener")
  focus.focus({ row: 9, col: 0 })
  destroy()
  expect(removed).toHaveBeenCalledWith("focusin", expect.any(Function), true)
  removed.mockRestore()
  cell(9)
  await settle()
  expect(document.activeElement).toBe(row)
})
