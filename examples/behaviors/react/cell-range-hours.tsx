import * as React from "react"
import {
  announce,
  byCell,
  byCellRange,
  createCellRange,
  createGridFocus,
  definePrimitive,
  selects,
  type CellRange,
  type GridCell,
} from "@ui-sdk/core"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const hours = [9, 10, 11, 12, 13, 14, 15, 16, 17]

const open: Record<string, number[]> = {
  Monday: [9, 10, 11],
  Tuesday: [13, 14, 15, 16],
  Wednesday: [9, 10],
  Thursday: [14, 15, 16, 17],
  Friday: [9],
  Saturday: [10, 11, 12, 13],
  Sunday: [],
}

const days = Object.keys(open)

const timeOf = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`

type AvailabilityState = {
  active: GridCell | null
  range: CellRange | null
  free: boolean[][]
}

const availability = definePrimitive({
  name: "availability",
  state: (): AvailabilityState => ({
    active: { row: 0, col: 0 },
    range: null,
    free: hours.map((hour) => days.map((day) => open[day].includes(hour))),
  }),
  api: (context) => {
    const { store } = context
    let stroke = { from: store.get().free, free: true }
    const grid = createGridFocus<AvailabilityState>(context, {
      key: "active",
      rows: () => hours.length,
      cols: () => days.length,
    })
    const range = createCellRange<AvailabilityState>(context, {
      key: "range",
      grid,
      rows: () => hours.length,
      cols: () => days.length,
      set: (value, { reason }) => {
        store.set({ range: value })
        if (reason === "drag") {
          mark(stroke.from, stroke.free)
        }
        return true
      },
      message: ({ top, left, bottom, right }) => {
        const on =
          left === right ? days[left] : `${days[left]} to ${days[right]}`
        const from = timeOf(hours[top])
        const to = timeOf(hours[bottom] + 1)
        return `${on}, ${from} to ${to} selected. Press Space to mark it.`
      },
    })
    const mark = (from: boolean[][], free: boolean) => {
      const state = store.get()
      store.set({
        free: from.map((cells, row) =>
          cells.map((cell, col) =>
            range.contains(state, { row, col }) ? free : cell
          )
        ),
      })
    }
    return {
      grid,
      range,
      press(event: PointerEvent, cell: GridCell) {
        range.pointerdown(event, cell)
        if (event.button === 0 && !event.shiftKey) {
          const { free } = store.get()
          stroke = { from: free, free: !free[cell.row][cell.col] }
          mark(free, stroke.free)
        }
      },
      keydown(event: KeyboardEvent) {
        if (
          range.keydown(event) ||
          (event.key !== " " && event.key !== "Enter")
        ) {
          return
        }
        const { active, free } = store.get()
        if (active) {
          event.preventDefault()
          mark(free, !free[active.row][active.col])
          announce(
            free[active.row][active.col] ? "Marked busy." : "Marked free."
          )
        }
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
    }),
    cell: slot<{ id: string; row: number; col: number }>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell, range: byCellRange }),
      attrs: (state, { props, api }) => {
        const free = state.free[props.row][props.col]
        return {
          role: "gridcell",
          tabindex: api.grid.tabIndex(state, props),
          "aria-label": `${days[props.col]} ${timeOf(hours[props.row])}, ${free ? "free" : "busy"}`,
          "data-free": free ? "" : undefined,
          ...api.range.cellAttrs(state, props),
        }
      },
      on: {
        keydown: (event, { api }) => api.keydown(event),
        pointerdown: (event, { api, props }) => api.press(event, props),
      },
      bind: (el, { api, props }) => api.range.bind(el, props),
    }),
    total: slot<object, { hours: number }>({
      state: (state) => ({ hours: state.free.flat().filter(Boolean).length }),
    }),
  }),
})

const parts = createParts(availability, {
  root: "div",
  grid: "div",
  total: "p",
})

const Availability = parts.Root

const AvailabilityGrid = parts.Grid

const AvailabilityTotal = parts.Total

function AvailabilityCell({
  row,
  col,
  ...props
}: { row: number; col: number } & PartProps<"div">) {
  return usePart(
    availability,
    "cell",
    { id: `${row}:${col}`, row, col },
    props,
    "div"
  )
}

function Example() {
  return (
    <Availability>
      <AvailabilityGrid aria-label="Hours you are free this week">
        <div role="row" data-slot="availability-row">
          <span
            role="columnheader"
            aria-label="Time"
            data-slot="availability-time"
          />
          {days.map((day) => (
            <span
              key={day}
              role="columnheader"
              aria-label={day}
              data-slot="availability-day"
            >
              {day.slice(0, 3)}
            </span>
          ))}
        </div>
        {hours.map((hour, row) => (
          <div key={hour} role="row" data-slot="availability-row">
            <span role="rowheader" data-slot="availability-time">
              {timeOf(hour)}
            </span>
            {days.map((day, col) => (
              <AvailabilityCell key={day} row={row} col={col} />
            ))}
          </div>
        ))}
      </AvailabilityGrid>
      <AvailabilityTotal>
        {({ hours }) => `${hours} ${hours === 1 ? "hour" : "hours"} free`}
      </AvailabilityTotal>
    </Availability>
  )
}

export { Example }
