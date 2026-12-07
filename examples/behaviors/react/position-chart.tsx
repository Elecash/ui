import * as React from "react"
import { definePrimitive, position } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const days = [
  { day: "Mon", name: "Monday", visitors: 820 },
  { day: "Tue", name: "Tuesday", visitors: 1240 },
  { day: "Wed", name: "Wednesday", visitors: 980 },
  { day: "Thu", name: "Thursday", visitors: 1460 },
  { day: "Fri", name: "Friday", visitors: 1720 },
  { day: "Sat", name: "Saturday", visitors: 1310 },
  { day: "Sun", name: "Sunday", visitors: 1580 },
]

const ceiling = 2000

const count = new Intl.NumberFormat("en-US")

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  signDisplay: "exceptZero",
})

const across = (index: number) => ((index + 0.5) / days.length) * 100

const up = (visitors: number) => 100 - (visitors / ceiling) * 100

const line = days
  .map((day, index) => `${across(index)},${up(day.visitors)}`)
  .join(" ")

const area = `${across(0)},100 ${line} ${across(days.length - 1)},100`

const total = days.reduce((sum, day) => sum + day.visitors, 0)

const describe = (index: number) =>
  `${days[index].name}, ${count.format(days[index].visitors)} visitors`

const changeFrom = (index: number) =>
  index === 0 ? null : days[index].visitors / days[index - 1].visitors - 1

type VisitsState = { day: number; hovered: boolean; focused: boolean }

const keys: Record<string, (day: number) => number> = {
  ArrowLeft: (day) => day - 1,
  ArrowDown: (day) => day - 1,
  ArrowRight: (day) => day + 1,
  ArrowUp: (day) => day + 1,
  Home: () => 0,
  End: () => days.length - 1,
}

const clampDay = (day: number) => Math.min(days.length - 1, Math.max(0, day))

const showing = (state: VisitsState) => state.hovered || state.focused

const visits = definePrimitive({
  name: "visits",
  state: (): VisitsState => ({
    day: days.length - 1,
    hovered: false,
    focused: false,
  }),
  api: (context) => {
    const { store } = context
    return {
      marker: () => context.element("marker"),
      arrow: () => context.element("arrow"),
      point(event: PointerEvent, plot: HTMLElement) {
        const box = plot.getBoundingClientRect()
        const day = Math.floor(
          ((event.clientX - box.left) / box.width) * days.length
        )
        store.set({ day: clampDay(day), hovered: true })
      },
      leave(event: PointerEvent) {
        if (event.pointerType !== "touch") {
          store.set({ hovered: false })
        }
      },
      focus(focused: boolean) {
        store.set({ focused })
      },
      keydown(event: KeyboardEvent) {
        const move = keys[event.key]
        if (!move) {
          return
        }
        event.preventDefault()
        store.set({ day: clampDay(move(store.get().day)) })
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    plot: slot({
      attrs: (state) => ({
        role: "slider",
        tabindex: "0",
        "aria-valuemin": "0",
        "aria-valuemax": String(days.length - 1),
        "aria-valuenow": String(state.day),
        "aria-valuetext": describe(state.day),
        style: "touch-action:pan-y",
      }),
      on: {
        pointerdown: (event, { el, api }) => api.point(event, el!),
        pointermove: (event, { el, api }) => api.point(event, el!),
        pointerleave: (event, { api }) => api.leave(event),
        focus: (_event, { api }) => api.focus(true),
        blur: (_event, { api }) => api.focus(false),
        keydown: (event, { api }) => api.keydown(event),
      },
    }),
    marker: slot({
      present: showing,
      attrs: (state) => ({
        "aria-hidden": "true",
        style: `--x:${across(state.day)}%;--y:${up(days[state.day].visitors)}%`,
      }),
    }),
    tip: slot<object, { day: number }>({
      present: showing,
      state: (state) => ({ day: state.day }),
      attrs: () => ({ "aria-hidden": "true" }),
      bind: (el, { api }) =>
        position(api.marker, el, {
          side: "top",
          align: "center",
          sideOffset: 10,
          arrow: api.arrow,
          arrowPadding: 10,
        }),
    }),
    arrow: slot({}),
  }),
})

const parts = createParts(visits, {
  root: "div",
  plot: "div",
  marker: "span",
  tip: "div",
  arrow: "span",
})

const Visits = parts.Root

const VisitsPlot = parts.Plot

const VisitsMarker = parts.Marker

const VisitsTip = parts.Tip

const VisitsArrow = parts.Arrow

function Example() {
  return (
    <Visits>
      <header>
        <span data-slot="hint">Visitors this week</span>
        <strong>{count.format(total)}</strong>
      </header>
      <VisitsPlot aria-label="Visitors by day">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points={area} />
          <polyline points={line} />
        </svg>
        {days.map((day, index) => (
          <span
            key={day.day}
            data-slot="visits-point"
            style={
              {
                "--x": `${across(index)}%`,
                "--y": `${up(day.visitors)}%`,
              } as React.CSSProperties
            }
          />
        ))}
        <VisitsMarker />
      </VisitsPlot>
      <div data-slot="visits-days" aria-hidden="true">
        {days.map((day) => (
          <span key={day.day}>{day.day}</span>
        ))}
      </div>
      <VisitsTip>
        {({ day }) => {
          const change = changeFrom(day)
          return (
            <>
              <span data-slot="hint">{days[day].name}</span>
              <strong>{count.format(days[day].visitors)} visitors</strong>
              {change !== null && (
                <span data-slot="hint">
                  {percent.format(change)} from {days[day - 1].day}
                </span>
              )}
              <VisitsArrow />
            </>
          )
        }}
      </VisitsTip>
    </Visits>
  )
}

export { Example }
