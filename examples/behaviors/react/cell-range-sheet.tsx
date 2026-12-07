import * as React from "react"
import {
  byCell,
  byCellRange,
  createCellRange,
  createGridFocus,
  definePrimitive,
  selects,
  type CellBounds,
  type CellRange,
  type GridCell,
} from "@ui-sdk/core"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const cells: (string | number)[][] = [
  ["Item", "Q1", "Q2", "Q3", "Q4"],
  ["Coffee", 4210, 3980, 3640, 4470],
  ["Tea", 1320, 1180, 960, 1410],
  ["Pastries", 2150, 2240, 2090, 2380],
  ["Bagels", 1780, 1920, 2010, 1850],
  ["Juice", 640, 890, 1240, 720],
  ["Beans", 510, 480, 450, 690],
]

const letters = "ABCDE"

const amount = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })

const nameOf = ({ top, left, bottom, right }: CellBounds) => {
  const start = `${letters[left]}${top + 1}`
  const end = `${letters[right]}${bottom + 1}`
  return start === end ? start : `${start}:${end}`
}

const totalsOf = ({ top, left, bottom, right }: CellBounds) => {
  const numbers = cells
    .slice(top, bottom + 1)
    .flatMap((row) => row.slice(left, right + 1))
    .filter((value) => typeof value === "number")
  const sum = numbers.reduce((total, value) => total + value, 0)
  return {
    sum: amount.format(sum),
    average: amount.format(numbers.length ? sum / numbers.length : 0),
  }
}

type WorkbookState = { active: GridCell | null; range: CellRange | null }

type WorkbookStatusState = { name: string; sum: string; average: string }

const workbook = definePrimitive({
  name: "workbook",
  state: (): WorkbookState => ({
    active: { row: 1, col: 1 },
    range: { anchor: { row: 1, col: 1 }, end: { row: 3, col: 2 } },
  }),
  api: (context) => {
    const grid = createGridFocus<WorkbookState>(context, {
      key: "active",
      rows: () => cells.length,
      cols: () => letters.length,
    })
    const range = createCellRange<WorkbookState>(context, {
      key: "range",
      grid,
      rows: () => cells.length,
      cols: () => letters.length,
      message: (bounds) => {
        const { sum, average } = totalsOf(bounds)
        const name = nameOf(bounds).replace(":", " to ")
        return `${name} selected. Sum ${sum}, average ${average}.`
      },
    })
    return {
      grid,
      range,
      pick(axis: string, index: number) {
        if (axis === "column") {
          grid.focus({ row: 0, col: index })
          range.selectColumns(index)
        } else if (axis === "row") {
          grid.focus({ row: index, col: 0 })
          range.selectRows(index)
        } else {
          grid.focus({ row: 0, col: 0 })
          range.selectAll()
        }
      },
      copy(event: ClipboardEvent) {
        const text = range.text(context.store.get(), ({ row, col }) =>
          String(cells[row][col])
        )
        event.preventDefault()
        event.clipboardData?.setData("text/plain", text)
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    grid: slot({
      attrs: () => ({
        role: "grid",
        style: "user-select:none;touch-action:none",
      }),
      on: {
        copy: (event, { api }) => api.copy(event as ClipboardEvent),
      },
    }),
    header: slot<{ id: string; axis: string; index: number }>({
      props: { axis: "string", index: "number" },
      attrs: (state, { props, api }) => {
        const bounds = api.range.bounds(state)!
        const covered =
          props.axis === "column"
            ? props.index >= bounds.left && props.index <= bounds.right
            : props.axis === "row" &&
              props.index >= bounds.top &&
              props.index <= bounds.bottom
        return {
          role: props.axis === "row" ? "rowheader" : "columnheader",
          "data-axis": props.axis,
          "data-covered": covered ? "" : undefined,
        }
      },
      on: {
        click: (_event, { api, props }) => api.pick(props.axis, props.index),
      },
    }),
    cell: slot<{ id: string; row: number; col: number }>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell, range: byCellRange }),
      attrs: (state, { props, api }) => ({
        role: "gridcell",
        tabindex: api.grid.tabIndex(state, props),
        "data-active": api.grid.isActive(state, props) ? "" : undefined,
        "data-number":
          typeof cells[props.row][props.col] === "number" ? "" : undefined,
        ...api.range.cellAttrs(state, props),
      }),
      on: {
        keydown: (event, { api }) => api.range.keydown(event),
        pointerdown: (event, { api, props }) =>
          api.range.pointerdown(event, props),
      },
      bind: (el, { api, props }) => api.range.bind(el, props),
    }),
    status: slot<object, WorkbookStatusState>({
      state: (state, { api }) => {
        const bounds = api.range.bounds(state)!
        return { name: nameOf(bounds), ...totalsOf(bounds) }
      },
    }),
  }),
})

const parts = createParts(workbook, { root: "div", grid: "div", status: "div" })

const Workbook = parts.Root

const WorkbookGrid = parts.Grid

const WorkbookStatus = parts.Status

function WorkbookHeader({
  axis,
  index,
  ...props
}: { axis: "all" | "column" | "row"; index: number } & PartProps<"div">) {
  return usePart(
    workbook,
    "header",
    { id: `${axis}:${index}`, axis, index },
    props,
    "div"
  )
}

function WorkbookCell({
  row,
  col,
  ...props
}: { row: number; col: number } & PartProps<"div">) {
  return usePart(
    workbook,
    "cell",
    { id: `${row}:${col}`, row, col },
    props,
    "div"
  )
}

function Example() {
  return (
    <Workbook>
      <WorkbookGrid aria-label="Sales by quarter">
        <div role="row" data-slot="workbook-row">
          <WorkbookHeader axis="all" index={0} aria-label="Select all" />
          {[...letters].map((letter, col) => (
            <WorkbookHeader key={letter} axis="column" index={col}>
              {letter}
            </WorkbookHeader>
          ))}
        </div>
        {cells.map((row, r) => (
          <div key={r} role="row" data-slot="workbook-row">
            <WorkbookHeader axis="row" index={r}>
              {r + 1}
            </WorkbookHeader>
            {row.map((value, c) => (
              <WorkbookCell key={c} row={r} col={c}>
                {typeof value === "number" ? amount.format(value) : value}
              </WorkbookCell>
            ))}
          </div>
        ))}
      </WorkbookGrid>
      <WorkbookStatus>
        {({ name, sum, average }) => (
          <>
            <span>{name}</span>
            <span>
              Sum <strong>{sum}</strong>
            </span>
            <span>
              Average <strong>{average}</strong>
            </span>
          </>
        )}
      </WorkbookStatus>
    </Workbook>
  )
}

export { Example }
