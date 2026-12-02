import * as React from "react"
import {
  byCell,
  createChange,
  createGridFocus,
  createInlineEdit,
  definePrimitive,
  selects,
  type GridCell,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const sizes = ["Small", "Large"]

const menu = [
  { name: "Espresso", prices: [2.5, 3] },
  { name: "Latte", prices: [3.75, 4.5] },
  { name: "Cappuccino", prices: [3.5, 4.25] },
  { name: "Mocha", prices: [4, 4.75] },
  { name: "Iced tea", prices: [2.75, 3.25] },
  { name: "Hot chocolate", prices: [3.25, 4] },
]

const start = menu.map((drink) => drink.prices)

const pricePattern = "\\$?\\d{1,2}(\\.\\d{1,2})?"

type PricelistState = {
  prices: number[][]
  active: GridCell | null
  editing: string | null
}

type PricelistCellState = { price: string; editing: boolean }

const cellOf = (id: string) => {
  const [row, col] = id.split(":").map(Number)
  return { row, col }
}

const pricelist = definePrimitive({
  name: "pricelist",
  state: (): PricelistState => ({
    prices: start,
    active: null,
    editing: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const grid = createGridFocus<PricelistState>(context, {
      key: "active",
      rows: () => menu.length,
      cols: () => sizes.length,
    })
    const edit = createInlineEdit<PricelistState>(context, {
      key: "editing",
      value: (id) => {
        const { row, col } = cellOf(id)
        return store.get().prices[row][col].toFixed(2)
      },
      commit: (id, text, details) => {
        if (!new RegExp(`^${pricePattern}$`).test(text.trim())) {
          return false
        }
        const { row, col } = cellOf(id)
        const price = Number(text.trim().replace("$", ""))
        return change(
          "prices",
          store
            .get()
            .prices.map((amounts, r) =>
              r === row
                ? amounts.map((amount, c) => (c === col ? price : amount))
                : amounts
            ),
          details
        )
      },
    })
    return {
      grid,
      edit,
      inputKeydown(event: KeyboardEvent) {
        const active = grid.active()
        if (!edit.inputKeydown(event) || !active) {
          return
        }
        const step = event.shiftKey ? -1 : 1
        if (event.key === "Enter") {
          grid.focus({ row: active.row + step, col: active.col })
        } else if (event.key === "Tab") {
          const index = active.row * sizes.length + active.col + step
          grid.focus({
            row: Math.floor(index / sizes.length),
            col: (index + sizes.length) % sizes.length,
          })
        }
      },
      reset: () => change("prices", start, { reason: "imperative" }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    grid: slot({ attrs: () => ({ role: "grid" }) }),
    row: slot<{ id: string }>({
      props: { id: "string" },
      attrs: () => ({ role: "row" }),
    }),
    cell: slot<{ id: string; row: number; col: number }, PricelistCellState>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell }),
      state: (state, { key, props }) => ({
        price: `$${state.prices[props.row][props.col].toFixed(2)}`,
        editing: state.editing === key,
      }),
      attrs: (state, { props, api }) => ({
        role: "gridcell",
        tabindex: api.grid.tabIndex(state, props),
        "data-changed":
          state.prices[props.row][props.col] !== start[props.row][props.col]
            ? ""
            : undefined,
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
    input: slot({
      attrs: () => ({
        inputmode: "decimal",
        autocomplete: "off",
        pattern: pricePattern,
        required: "",
      }),
      on: {
        keydown: (event, { api }) => api.inputKeydown(event),
        focusout: (event, { api }) =>
          api.edit.end("focus-out", event) || api.edit.cancel(),
      },
      bind: (el, { api }) => api.edit.bindInput(el as HTMLInputElement),
    }),
    reset: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.reset(),
    }),
  }),
})

const parts = createParts(pricelist, {
  root: "div",
  grid: "div",
  row: "div",
  input: "input",
  reset: "button",
})

const Pricelist = parts.Root

const PricelistGrid = parts.Grid

const PricelistRow = parts.Row

const PricelistInput = parts.Input

const PricelistReset = parts.Reset

function PricelistCell({
  row,
  col,
  ...props
}: { row: number; col: number } & PartProps<"div", PricelistCellState>) {
  return usePart(
    pricelist,
    "cell",
    { id: `${row}:${col}`, row, col },
    props,
    "div"
  )
}

function Example() {
  return (
    <Pricelist>
      <div data-slot="controls">
        <PricelistReset render={<Button data-size="sm" />}>
          Reset Prices
        </PricelistReset>
      </div>
      <PricelistGrid aria-label="Drink prices">
        <PricelistRow id="sizes">
          <div role="columnheader" data-slot="pricelist-drink">
            Drink
          </div>
          {sizes.map((size) => (
            <div key={size} role="columnheader" data-slot="pricelist-size">
              {size}
            </div>
          ))}
        </PricelistRow>
        {menu.map((drink, row) => (
          <PricelistRow key={drink.name} id={drink.name}>
            <div role="rowheader" data-slot="pricelist-drink">
              {drink.name}
            </div>
            {sizes.map((size, col) => (
              <PricelistCell key={size} row={row} col={col}>
                {({ price, editing }) =>
                  editing ? (
                    <PricelistInput aria-label={`${drink.name}, ${size}`} />
                  ) : (
                    price
                  )
                }
              </PricelistCell>
            ))}
          </PricelistRow>
        ))}
      </PricelistGrid>
    </Pricelist>
  )
}

export { Example }
