import * as React from "react"
import {
  announce,
  createChange,
  createLasso,
  createRovingFocus,
  createSelection,
  definePrimitive,
  live,
  spatialMove,
  type LassoDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const rows = ["A", "B", "C", "D", "E", "F"]
const numbers = [1, 2, 3, 4, 5, 6, 7, 8]
const booked = ["A4", "A5", "B7", "C1", "C2", "D5", "D6", "E3", "F6", "F7"]
const price = 12

type SeatsState = {
  selected: string[]
  taken: string[]
  focused: string | null
  lasso: LassoDraft | null
}

const seats = definePrimitive({
  name: "boxoffice",
  state: (): SeatsState => ({
    selected: [],
    taken: booked,
    focused: null,
    lasso: null,
  }),
  live: ["lasso"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const free = (key: string) => !store.get().taken.includes(key)
    const count = (total: number) =>
      `${total} ${total === 1 ? "seat" : "seats"}`
    const roving = createRovingFocus<SeatsState, { value: string }>(context, {
      slot: "seat",
      key: "focused",
      move: spatialMove(),
    })
    return {
      roving,
      selection: createSelection(context, {
        key: "selected",
        set: (value, details) => change("selected", value, details),
        order: () => roving.items().map((item) => item.key),
        multiple: () => true,
        selectable: free,
      }),
      lasso: createLasso<SeatsState>(context, {
        slot: "seat",
        draft: "lasso",
        selected: () => store.get().selected,
        set: (keys, details) => change("selected", keys, details),
        selectable: free,
        message: (total) => `${count(total)} selected`,
      }),
      book() {
        const { selected, taken } = store.get()
        if (selected.length) {
          store.set({ taken: [...taken, ...selected], selected: [] })
          announce(`${count(selected.length)} booked.`)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { selected: string[] }>({
      state: (state) => ({ selected: state.selected }),
      attrs: () => ({ role: "group" }),
    }),
    hall: slot({
      attrs: () => ({
        style: "position:relative;touch-action:none;user-select:none",
      }),
      live: live<SeatsState, any, object>((state) => ({
        "data-drawing": state.lasso ? "" : undefined,
      })),
      on: {
        pointerdown: (event, { el, api }) => api.lasso.pointerdown(event, el!),
      },
    }),
    seat: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const taken = state.taken.includes(part.key)
        return {
          type: "button",
          "aria-label": `Seat ${part.key}${taken ? ", taken" : ""}`,
          "aria-pressed": taken
            ? undefined
            : String(state.selected.includes(part.key)),
          "aria-disabled": taken ? "true" : undefined,
          tabindex: part.api.roving.tabIndex(state, part),
        }
      },
      live: live<SeatsState, any, { value: string }>((state, { api, key }) => ({
        "data-lassoed": api.lasso.touches(state, key) ? "" : undefined,
      })),
      press: ({ api, key }, event) =>
        api.selection.toggle(key, { reason: "item-press", event }),
      on: {
        keydown: (event, { el, api }) => api.roving.keydown(event, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    lasso: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live<SeatsState, any, object>((state, { api }) => ({
        style: api.lasso.style(state),
      })),
    }),
    book: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.selected.length ? undefined : "true",
      }),
      press: ({ api }) => api.book(),
    }),
  }),
})

const parts = createParts(seats, {
  root: "div",
  hall: "div",
  seat: "button",
  lasso: "div",
  book: "button",
})

const Seats = parts.Root

const SeatsHall = parts.Hall

const SeatsSeat = parts.Seat

const SeatsLasso = parts.Lasso

const SeatsBook = parts.Book

function Example() {
  return (
    <Seats aria-label="Choose your seats">
      {({ selected }) => (
        <>
          <SeatsHall>
            <div data-slot="boxoffice-screen">Screen</div>
            {rows.map((row) => (
              <div key={row} data-slot="boxoffice-row">
                <span aria-hidden="true">{row}</span>
                {numbers.map((number) => (
                  <SeatsSeat key={number} value={`${row}${number}`} />
                ))}
                <span aria-hidden="true">{row}</span>
              </div>
            ))}
            <SeatsLasso />
          </SeatsHall>
          <div data-slot="boxoffice-legend">
            <span>Free</span>
            <span data-variant="selected">Selected</span>
            <span data-variant="taken">Taken</span>
          </div>
          <div data-slot="boxoffice-order">
            <p>
              {selected.length
                ? `${selected.length} × $${price} = $${selected.length * price}`
                : `$${price} a seat`}
              <span data-slot="hint">
                {selected.length
                  ? [...selected].sort().join(", ")
                  : "No seats selected"}
              </span>
            </p>
            <SeatsBook>Book Seats</SeatsBook>
          </div>
        </>
      )}
    </Seats>
  )
}

export { Example }
