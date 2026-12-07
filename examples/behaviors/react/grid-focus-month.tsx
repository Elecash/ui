import * as React from "react"
import {
  byCell,
  createGridFocus,
  definePrimitive,
  isRTL,
  selects,
  type GridCell,
} from "@ui-sdk/core"
import {
  addDays,
  addMonths,
  daysBetween,
  formatDate,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  weekdayNames,
  type ISODate,
} from "@ui-sdk/core/date"
import { Button } from "@ui-sdk/react/button"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

const events: Record<ISODate, string> = {
  "2026-05-16": "Game night",
  "2026-05-28": "Dentist",
  "2026-06-03": "Book club",
  "2026-06-09": "Haircut",
  "2026-06-13": "Picnic",
  "2026-06-18": "Recital",
  "2026-06-24": "Vet visit",
  "2026-06-27": "Road trip",
  "2026-07-04": "Fireworks",
  "2026-07-15": "Camping",
}

const weekdays = weekdayNames("en-US", "short")

const moves: Record<string, (date: ISODate, rtl: boolean) => ISODate> = {
  ArrowUp: (date) => addDays(date, -7),
  ArrowDown: (date) => addDays(date, 7),
  ArrowLeft: (date, rtl) => addDays(date, rtl ? 1 : -1),
  ArrowRight: (date, rtl) => addDays(date, rtl ? -1 : 1),
  PageUp: (date) => addMonths(date, -1),
  PageDown: (date) => addMonths(date, 1),
}

type MonthState = {
  month: ISODate
  picked: ISODate
  active: GridCell | null
}

type MonthDayState = {
  day: number
  event: string | undefined
}

const dateAt = (month: ISODate, { row, col }: GridCell) =>
  addDays(startOfWeek(month), row * 7 + col)

const cellOf = (date: ISODate) => {
  const days = daysBetween(startOfWeek(startOfMonth(date)), date)
  return { row: Math.floor(days / 7), col: days % 7 }
}

const monthView = definePrimitive({
  name: "month-view",
  state: (): MonthState => ({
    month: "2026-06-01",
    picked: "2026-06-13",
    active: cellOf("2026-06-13"),
  }),
  api: (context) => {
    const { store } = context
    const grid = createGridFocus<MonthState>(context, {
      key: "active",
      rows: () => 6,
      cols: () => 7,
      disabled: (cell) => {
        const { month } = store.get()
        return !isSameMonth(dateAt(month, cell), month)
      },
    })
    const show = (date: ISODate) => {
      store.set({ month: startOfMonth(date) })
      grid.focus(cellOf(date))
    }
    return {
      grid,
      turn(by: number) {
        const { month, active } = store.get()
        store.set({
          month: addMonths(month, by),
          active: active && cellOf(addMonths(dateAt(month, active), by)),
        })
      },
      pick(cell: GridCell) {
        const date = dateAt(store.get().month, cell)
        show(date)
        store.set({ picked: date })
      },
      keydown(event: KeyboardEvent, cell: GridCell) {
        const date = dateAt(store.get().month, cell)
        const to = moves[event.key]?.(date, isRTL(event.target as Element))
        if (!to || event.altKey || event.ctrlKey || event.metaKey) {
          return grid.keydown(event)
        }
        event.preventDefault()
        show(to)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { title: string }>({
      state: (state) => ({
        title: formatDate(state.month, "en-US", {
          month: "long",
          year: "numeric",
        }),
      }),
    }),
    turn: slot<{ id: string; by: number }>({
      props: { by: "number" },
      press: ({ api, props }) => api.turn(props.by),
    }),
    grid: slot({ attrs: () => ({ role: "grid" }) }),
    day: slot<{ id: string; row: number; col: number }, MonthDayState>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell }),
      state: (state, { props }) => {
        const date = dateAt(state.month, props)
        return { day: Number(date.slice(8)), event: events[date] }
      },
      attrs: (state, { props, api }) => {
        const date = dateAt(state.month, props)
        const label = formatDate(date, "en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })
        return {
          role: "gridcell",
          tabindex: api.grid.tabIndex(state, props),
          "aria-label": events[date] ? `${label}, ${events[date]}` : label,
          "aria-selected": String(date === state.picked),
          "data-outside": isSameMonth(date, state.month) ? undefined : "",
        }
      },
      on: {
        keydown: (event, { api, props }) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            api.pick(props)
          } else {
            api.keydown(event, props)
          }
        },
        pointerdown: (event, { api, props }) =>
          api.grid.focus(props, { reason: "item-press", event }),
        click: (_event, { api, props }) => api.pick(props),
      },
      bind: (el, { api, props }) => api.grid.bind(el, props),
    }),
    agenda: slot<object, { date: string; event: string | undefined }>({
      state: (state) => ({
        date: formatDate(state.picked, "en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        }),
        event: events[state.picked],
      }),
    }),
  }),
})

const parts = createParts(monthView, {
  root: "div",
  grid: "div",
  agenda: "div",
})

const Month = parts.Root

const MonthGrid = parts.Grid

const MonthAgenda = parts.Agenda

function MonthTurn({ by, ...props }: { by: number } & PartProps<"button">) {
  return usePart(
    monthView,
    "turn",
    { id: String(by), by },
    { render: <Button data-size="sm" />, ...props },
    "button"
  )
}

function MonthDay({
  row,
  col,
  ...props
}: { row: number; col: number } & PartProps<"div", MonthDayState>) {
  return usePart(
    monthView,
    "day",
    { id: `${row}:${col}`, row, col },
    props,
    "div"
  )
}

function Example() {
  return (
    <Month>
      {({ title }) => (
        <>
          <div data-slot="month-view-bar">
            <h3 aria-live="polite">{title}</h3>
            <MonthTurn by={-1} aria-label="Previous month">
              <ChevronLeftIcon aria-hidden="true" data-mirror />
            </MonthTurn>
            <MonthTurn by={1} aria-label="Next month">
              <ChevronRightIcon aria-hidden="true" data-mirror />
            </MonthTurn>
          </div>
          <MonthGrid aria-label={title}>
            <div role="row" data-slot="month-view-week">
              {weekdays.map((name) => (
                <span key={name} role="columnheader">
                  {name}
                </span>
              ))}
            </div>
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div key={row} role="row" data-slot="month-view-week">
                {weekdays.map((name, col) => (
                  <MonthDay key={name} row={row} col={col}>
                    {({ day, event }) => (
                      <>
                        {day}
                        {event && (
                          <span data-slot="month-view-event">{event}</span>
                        )}
                      </>
                    )}
                  </MonthDay>
                ))}
              </div>
            ))}
          </MonthGrid>
          <MonthAgenda>
            {({ date, event }) => (
              <>
                <strong>{date}</strong>
                <span data-slot="hint">{event ?? "Nothing planned"}</span>
              </>
            )}
          </MonthAgenda>
        </>
      )}
    </Month>
  )
}

export { Example }
