// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import {
  createChange,
  createTreeReorder,
  definePrimitive,
  type TreeReorderDraft,
  type TreeReorderRow,
} from "../src/index"
import { bind } from "../src/foundation/kernel/part"

type State = { rows: TreeReorderRow[]; moving: TreeReorderDraft | null }

const outline = definePrimitive({
  name: "outline",
  options: { defaultRows: "value" },
  state: (options: { defaultRows: TreeReorderRow[] }): State => ({
    rows: options.defaultRows,
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    const tree = createTreeReorder<State>(context, {
      key: "rows",
      draft: "moving",
      set: (value, details) => change("rows", value, details),
    })
    return { tree }
  },
  slots: (slot) => ({
    row: slot<{ value: string }>({
      props: { value: "string" },
      bind: (el, { api, key }) => api.tree.bind(el, key),
    }),
  }),
})

const cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
  document.body.replaceChildren()
})

test.each([false, true])(
  "move() from a button inside a row keeps focus there (disabled after: %s)",
  async (disables) => {
    const defaultRows = [
      { key: "intro", depth: 0 },
      { key: "welcome", depth: 1 },
      { key: "goals", depth: 1 },
    ]
    const instance = outline({ id: "o", defaultRows })
    cleanups.push(instance.destroy)
    const list = document.body.appendChild(document.createElement("div"))
    const els = new Map<string, HTMLElement>()
    for (const row of defaultRows) {
      const el = list.appendChild(document.createElement("div"))
      el.tabIndex = 0
      const up = el.appendChild(document.createElement("button"))
      up.textContent = `Move ${row.key} up`
      up.addEventListener("click", () =>
        instance.api.tree.move(row.key, "intro", 0)
      )
      cleanups.push(bind(instance.part("row", { value: row.key }), el))
      els.set(row.key, el)
    }
    // A keyed framework moves the row whose place changed, which drops its focus.
    cleanups.push(
      instance.subscribe(() => {
        let next = list.firstElementChild
        for (const row of instance.api.tree.rows(instance.get())) {
          const el = els.get(row.key)!
          if (el === next) {
            next = next.nextElementSibling
          } else {
            list.insertBefore(el, next)
          }
          el.querySelector("button")!.disabled =
            disables && el === list.firstElementChild
        }
      })
    )
    const up = els.get("goals")!.querySelector("button")!
    up.focus()
    up.click()
    await new Promise((resolve) => setTimeout(resolve))
    expect(els.get("goals")!.nextElementSibling).toBe(els.get("intro"))
    expect(document.activeElement).toBe(disables ? els.get("goals") : up)
  }
)
