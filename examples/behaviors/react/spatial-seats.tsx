import * as React from "react"
import {
  createRovingFocus,
  css,
  definePrimitive,
  selects,
  spatialMove,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const rows = [
  { name: "A", radius: 3.6, count: 4, price: 18 },
  { name: "B", radius: 4.6, count: 6, price: 18 },
  { name: "C", radius: 5.6, count: 8, price: 18 },
  { name: "D", radius: 6.8, count: 10, price: 12 },
  { name: "E", radius: 7.8, count: 12, price: 12 },
]

const taken = ["A2", "B3", "B4", "C6", "C7", "D1", "D2", "D8", "E5", "E6", "E7"]

const seats = Object.fromEntries(
  rows.flatMap(({ name, radius, count, price }, row) =>
    Array.from({ length: count }, (_, index) => {
      const fromAisle = index - (count - 1) / 2
      const arc = fromAisle * 0.95 + Math.sign(fromAisle) * 0.425
      const id = `${name}${index + 1}`
      return [
        id,
        {
          row,
          label: `Row ${name}, seat ${index + 1}`,
          angle: (arc / radius) * (180 / Math.PI),
          x: radius * Math.sin(arc / radius),
          y: radius * Math.cos(arc / radius),
          price,
          taken: taken.includes(id),
        },
      ]
    })
  )
)

type AuditoriumState = { focused: string | null; chosen: string[] }

const auditorium = definePrimitive({
  name: "auditorium",
  state: (): AuditoriumState => ({ focused: null, chosen: ["C4", "C5"] }),
  api: (context) => {
    const { store } = context
    const nearest = spatialMove({
      rect: (_el, key) => {
        const { angle, row } = seats[key]
        return { left: angle, right: angle, top: row * 20, bottom: row * 20 }
      },
    })
    return {
      roving: createRovingFocus<AuditoriumState, { value: string }>(context, {
        slot: "seat",
        key: "focused",
        disabled: (item) => seats[item.key].taken,
        move: (event, group) => {
          const arrow =
            event.key.startsWith("Arrow") && !event.ctrlKey && !event.metaKey
          return nearest(event, group) ?? (arrow ? group.from.key : undefined)
        },
      }),
      toggle(key: string) {
        if (seats[key].taken) {
          return
        }
        const { chosen } = store.get()
        store.set({
          chosen: chosen.includes(key)
            ? chosen.filter((other) => other !== key)
            : [...chosen, key],
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { chosen: string[] }>({
      attrs: () => ({ role: "group" }),
      state: (state) => ({ chosen: state.chosen }),
    }),
    seat: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => {
        const seat = seats[part.key]
        return {
          type: "button",
          "aria-label": seat.taken ? `${seat.label}, taken` : seat.label,
          "aria-disabled": seat.taken ? "true" : undefined,
          "aria-pressed": seat.taken
            ? undefined
            : String(state.chosen.includes(part.key)),
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            "--x": seat.x.toFixed(3),
            "--y": seat.y.toFixed(3),
            "--turn": `${(-seat.angle).toFixed(2)}deg`,
          }),
        }
      },
      press: ({ api, key }) => api.toggle(key),
      on: { keydown: (event, { el, api }) => api.roving.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(auditorium, { root: "div", seat: "button" })

const Auditorium = parts.Root

const AuditoriumSeat = parts.Seat

function Example() {
  return (
    <Auditorium aria-label="Choose your seats">
      {({ chosen }) => (
        <>
          <div data-slot="auditorium-hall">
            <div data-slot="auditorium-stage" aria-hidden="true">
              Stage
            </div>
            {rows.map((row) => (
              <span
                key={row.name}
                data-slot="auditorium-row"
                aria-hidden="true"
                style={{ "--y": row.radius } as React.CSSProperties}
              >
                {row.name}
              </span>
            ))}
            {Object.keys(seats).map((id) => (
              <AuditoriumSeat key={id} value={id}>
                {id.slice(1)}
              </AuditoriumSeat>
            ))}
          </div>
          <div data-slot="auditorium-footer">
            <ul aria-label="Legend">
              <li data-seat="free">Free</li>
              <li data-seat="taken">Taken</li>
              <li data-seat="chosen">Yours</li>
            </ul>
            <p data-slot="output" aria-live="polite">
              {chosen.length
                ? `${chosen.join(", ")} · $${chosen.reduce((total, id) => total + seats[id].price, 0)}`
                : "No seats chosen"}
            </p>
          </div>
        </>
      )}
    </Auditorium>
  )
}

export { Example }
