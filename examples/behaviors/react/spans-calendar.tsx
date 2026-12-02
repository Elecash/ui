import * as React from "react"
import {
  createChange,
  createSpans,
  css,
  definePrimitive,
  stackSpans,
  type Span,
  type SpansDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

type Event = Span & { title: string }

type CalendarState = { events: Event[]; draft: SpansDraft<Event> | null }

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"]

const hours = [9, 10, 11, 12, 13, 14, 15, 16]

const time = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`

let made = 0

const calendar = definePrimitive({
  name: "agenda",
  state: (): CalendarState => ({
    events: [
      { id: "standup", track: "Mon", start: 540, end: 600, title: "Standup" },
      {
        id: "design",
        track: "Tue",
        start: 570,
        end: 660,
        title: "Design",
      },
      {
        id: "lunch",
        track: "Tue",
        start: 720,
        end: 780,
        title: "Lunch",
      },
      {
        id: "review",
        track: "Wed",
        start: 840,
        end: 960,
        title: "Review",
      },
      { id: "focus", track: "Thu", start: 600, end: 780, title: "Focus" },
      { id: "demo", track: "Fri", start: 900, end: 960, title: "Demo" },
    ],
    draft: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      spans: createSpans<CalendarState, Event>(context, {
        key: "events",
        draft: "draft",
        set: (value, details) => change("events", value, details),
        min: () => 9 * 60,
        max: () => 17 * 60,
        step: () => 30,
        size: () => 60,
        tracks: () => days,
        create: (span) => ({
          ...span,
          id: `event-${++made}`,
          title: "New event",
        }),
        label: (event) =>
          `${event.title}, ${event.track} ${time(event.start)} to ${time(event.end)}`,
        createAutoScroll: false,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    day: slot<{ value: string }, { events: Event[] }>({
      props: { value: "string" },
      state: (state, { api, key }) => ({
        events: api.spans.spansOn(state, key),
      }),
      attrs: () => ({
        role: "group",
        style: "position:relative;touch-action:none;user-select:none",
      }),
      on: {
        pointerdown: (event, { api, key }) =>
          api.spans.trackPointerdown(event, key),
      },
      bind: (el, { api, key }) => api.spans.bindTrack(el, key),
    }),
    event: slot<{ value: string }, { event: Event }>({
      props: { value: "string" },
      present: (state, { api, key }) =>
        api.spans.spans(state).some((event) => event.id === key),
      state: (state, { api, key }) => ({
        event: api.spans.spans(state).find((event) => event.id === key)!,
      }),
      attrs: (state, { api, key }) => {
        const events = api.spans.spans(state)
        const event = events.find((other) => other.id === key)!
        const lanes = stackSpans(
          events.filter((other) => other.track === event.track)
        )
        return {
          tabindex: "0",
          "aria-label": `${event.title}, ${event.track} ${time(event.start)} to ${time(event.end)}`,
          ...api.spans.spanAttrs(state, key),
          style: api.spans.spanStyle(event, lanes.get(key)),
        }
      },
      on: {
        pointerdown: (event, { api, key }) =>
          api.spans.spanPointerdown(event, key),
        keydown: (event, { api, key }) => api.spans.keydown(event, key),
      },
      bind: (el, { api, key }) => api.spans.bindSpan(el, key),
    }),
    edge: slot({
      attrs: () => ({
        "data-span-edge": "end",
        style: css({
          position: "absolute",
          left: "0",
          right: "0",
          bottom: "0",
          height: "6px",
          cursor: "ns-resize",
        }),
      }),
    }),
  }),
})

const parts = createParts(calendar, {
  root: "div",
  day: "div",
  event: "div",
  edge: "div",
})

const Calendar = parts.Root

const CalendarDay = parts.Day

const CalendarEvent = parts.Event

const CalendarEdge = parts.Edge

function Example() {
  return (
    <Calendar>
      <div data-slot="agenda-head">
        {days.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div data-slot="agenda-grid">
        <div data-slot="agenda-hours" aria-hidden="true">
          {hours.map((hour) => (
            <div key={hour}>{hour}:00</div>
          ))}
        </div>
        {days.map((day) => (
          <CalendarDay key={day} value={day} aria-label={day}>
            {({ events }) =>
              events.map((event) => (
                <CalendarEvent key={event.id} value={event.id}>
                  {({ event }) => (
                    <>
                      <strong>{event.title}</strong>
                      <span>
                        {time(event.start)}–{time(event.end)}
                      </span>
                      <CalendarEdge />
                    </>
                  )}
                </CalendarEvent>
              ))
            }
          </CalendarDay>
        ))}
      </div>
    </Calendar>
  )
}

export { Example }
