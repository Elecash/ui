import * as React from "react"
import {
  byCell,
  createGridFocus,
  createInlineEdit,
  definePrimitive,
  selects,
  type GridCell,
} from "@ui-sdk/core"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const months = ["Jan", "Feb", "Mar"]

const plan = [
  { name: "Rent", amounts: [1200, 1200, 1200] },
  { name: "Food", amounts: [420, 385, 460] },
  { name: "Transit", amounts: [90, 240, 65] },
  { name: "Bills", amounts: [130, 118, 104] },
  { name: "Fun", amounts: [160, 95, 210] },
  { name: "Savings", amounts: [300, 300, 300] },
]

type BudgetState = {
  amounts: number[][]
  active: GridCell | null
  editing: string | null
}

type BudgetCellState = { amount: string; editing: boolean }

const sum = (values: number[]) => values.reduce((total, value) => total + value)

const isTotal = ({ row, col }: GridCell) =>
  row === plan.length || col === months.length

const amountAt = (amounts: number[][], { row, col }: GridCell) =>
  sum(
    (row < amounts.length ? [amounts[row]] : amounts).map((monthly) =>
      col < monthly.length ? monthly[col] : sum(monthly)
    )
  )

const cellOf = (id: string) => {
  const [row, col] = id.split(":").map(Number)
  return { row, col }
}

const budget = definePrimitive({
  name: "budget-sheet",
  state: (): BudgetState => ({
    amounts: plan.map((category) => category.amounts),
    active: null,
    editing: null,
  }),
  api: (context) => {
    const { store } = context
    const grid = createGridFocus<BudgetState>(context, {
      key: "active",
      rows: () => plan.length + 1,
      cols: () => months.length + 1,
    })
    const edit = createInlineEdit<BudgetState>(context, {
      key: "editing",
      value: (id) => String(amountAt(store.get().amounts, cellOf(id))),
      disabled: (id) => isTotal(cellOf(id)),
      commit: (id, text) => {
        const cell = cellOf(id)
        const amount = Math.round(Number(text.replace(/[$,\s]/g, "")))
        if (Number.isNaN(amount) || amount < 0) {
          return true
        }
        store.set({
          amounts: store
            .get()
            .amounts.map((monthly, row) =>
              row === cell.row
                ? monthly.map((value, col) =>
                    col === cell.col ? amount : value
                  )
                : monthly
            ),
        })
        return true
      },
    })
    return {
      grid,
      edit,
      editorKeydown(event: KeyboardEvent) {
        const active = grid.active()
        if (!edit.inputKeydown(event) || !active) {
          return
        }
        const step = event.shiftKey ? -1 : 1
        if (event.key === "Enter") {
          grid.focus({ row: active.row + step, col: active.col })
        } else if (event.key === "Tab") {
          grid.focus({ row: active.row, col: active.col + step })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "grid" }) }),
    row: slot<{ id: string }>({
      props: { id: "string" },
      attrs: () => ({ role: "row" }),
    }),
    cell: slot<{ id: string; row: number; col: number }, BudgetCellState>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell }),
      state: (state, { key, props }) => ({
        amount: amountAt(state.amounts, props).toLocaleString("en-US"),
        editing: state.editing === key,
      }),
      attrs: (state, { props, api }) => ({
        role: "gridcell",
        tabindex: api.grid.tabIndex(state, props),
        "aria-readonly": isTotal(props) ? "true" : undefined,
        "data-active": api.grid.isActive(state, props) ? "" : undefined,
      }),
      on: {
        keydown: (event, { api, key, store }) =>
          store.get().editing ||
          api.edit.keydown(event, key) ||
          api.grid.keydown(event),
        pointerdown: (event, { api, key, props, store }) =>
          store.get().editing === key ||
          api.grid.focus(props, { reason: "item-press", event }),
        dblclick: (event, { api, key }) => api.edit.dblclick(event, key),
      },
      bind: (el, { api, props }) => api.grid.bind(el, props),
    }),
    editor: slot({
      attrs: () => ({ inputmode: "numeric", autocomplete: "off" }),
      on: {
        keydown: (event, { api }) => api.editorKeydown(event),
        focusout: (event, { api }) => api.edit.end("focus-out", event),
      },
      bind: (el, { api }) => api.edit.bindInput(el as HTMLInputElement),
    }),
  }),
})

const parts = createParts(budget, { root: "div", row: "div", editor: "input" })

const Budget = parts.Root

const BudgetRow = parts.Row

const BudgetEditor = parts.Editor

function BudgetCell({
  row,
  col,
  ...props
}: { row: number; col: number } & PartProps<"div", BudgetCellState>) {
  return usePart(
    budget,
    "cell",
    { id: `${row}:${col}`, row, col },
    props,
    "div"
  )
}

function Example() {
  return (
    <Budget aria-label="Budget, in dollars">
      <BudgetRow id="months">
        <div role="columnheader" data-slot="budget-sheet-category">
          Category
        </div>
        {[...months, "Total"].map((month) => (
          <div key={month} role="columnheader" data-slot="budget-sheet-month">
            {month}
          </div>
        ))}
      </BudgetRow>
      {[...plan.map((category) => category.name), "Total"].map((name, row) => (
        <BudgetRow key={name} id={name}>
          <div role="rowheader" data-slot="budget-sheet-category">
            {name}
          </div>
          {[...months, "Total"].map((month, col) => (
            <BudgetCell key={month} row={row} col={col}>
              {({ amount, editing }) =>
                editing ? (
                  <BudgetEditor aria-label={`${name}, ${month}`} />
                ) : (
                  amount
                )
              }
            </BudgetCell>
          ))}
        </BudgetRow>
      ))}
    </Budget>
  )
}

export { Example }
