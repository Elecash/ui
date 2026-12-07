import * as React from "react"
import {
  announce,
  bindDrag,
  bindDragPreview,
  createAutoScroll,
  createChange,
  createRovingFocus,
  definePrimitive,
  dragThreshold,
  keepFocus,
  type DragPreview,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const hours = Array.from({ length: 14 }, (_, index) => index + 7)

const events: Record<string, { title: string; hour: number }> = {
  run: { title: "Morning run", hour: 7 },
  standup: { title: "Team standup", hour: 9 },
  review: { title: "Design review", hour: 10 },
  lunch: { title: "Lunch with Sam", hour: 12 },
  dentist: { title: "Dentist", hour: 15 },
  groceries: { title: "Pick up groceries", hour: 17 },
  dinner: { title: "Dinner at home", hour: 19 },
}

const clock = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`

type DayState = {
  plan: Record<string, number>
  focused: string | null
  dragging: string | null
  over: number | null
}

const day = definePrimitive({
  name: "dayplan",
  state: (): DayState => ({
    plan: Object.fromEntries(
      Object.entries(events).map(([key, event]) => [key, event.hour])
    ),
    focused: null,
    dragging: null,
    over: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())
    const free = (hour: number, key: string) =>
      Object.entries(store.get().plan).every(
        ([other, at]) => other === key || at !== hour
      )
    const moveTo = (
      key: string,
      hour: number,
      details: { reason: "drag" | "move-key"; event: Event }
    ) => {
      const { plan } = store.get()
      if (
        plan[key] !== hour &&
        change("plan", { ...plan, [key]: hour }, details)
      ) {
        announce(`${events[key].title} moved to ${clock(hour)}.`)
        keepFocus(() => context.element("event", key))
      }
    }
    return {
      roving: createRovingFocus<DayState, { value: string }>(context, {
        slot: "event",
        key: "focused",
      }),
      reveal() {
        requestAnimationFrame(() =>
          context
            .element("event", store.get().focused ?? undefined)
            ?.scrollIntoView({ block: "nearest" })
        )
      },
      keydown(event: KeyboardEvent, key: string) {
        const step =
          event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
        if (!event.altKey || !step) {
          return false
        }
        event.preventDefault()
        let hour = store.get().plan[key] + step
        while (hours.includes(hour) && !free(hour, key)) {
          hour += step
        }
        if (hours.includes(hour)) {
          moveTo(key, hour, { reason: "move-key", event })
        }
        return true
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        let preview: DragPreview | undefined
        let pointer = { x: event.clientX, y: event.clientY }
        const findHour = () => {
          const row = document
            .elementsFromPoint(pointer.x, pointer.y)
            .find((hit) => hit.matches("[data-hour]"))
          const hour = Number(row?.getAttribute("data-hour"))
          store.set({ over: row && free(hour, key) ? hour : null })
        }
        const scroll = createAutoScroll({
          edge: 40,
          speed: 6,
          ignore: () => preview?.el,
          onScroll: findHour,
        })
        stop?.()
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, pointer)
            store.set({ dragging: key })
          },
          onMove: ({ x, y }) => {
            pointer = { x, y }
            preview?.move(x, y)
            scroll.update(x, y)
            findHour()
          },
          onEnd: (end, canceled) => {
            const { over } = store.get()
            stop?.()
            if (over !== null && !canceled) {
              moveTo(key, over, { reason: "drag", event: end })
            }
          },
        })
        stop = () => {
          release()
          scroll.stop()
          preview?.remove()
          stop = undefined
          store.set({ dragging: null, over: null })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { plan: Record<string, number> }>({
      state: (state) => ({ plan: state.plan }),
    }),
    hours: slot({ attrs: () => ({ role: "list" }) }),
    hour: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "listitem",
        "data-hour": part.key,
        "data-over": state.over === Number(part.key) ? "" : undefined,
      }),
    }),
    event: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "group",
        "aria-roledescription": "event",
        "aria-label": `${events[part.key].title}, ${clock(state.plan[part.key])}`,
        "aria-keyshortcuts": "Alt+ArrowUp Alt+ArrowDown",
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": state.dragging === part.key ? "" : undefined,
        style: "touch-action:none;user-select:none",
      }),
      on: {
        keydown: (event, { el, api, key }) => {
          if (api.keydown(event, key) || api.roving.keydown(event, el!)) {
            api.reveal()
          }
        },
        pointerdown: (event, { el, api, key }) =>
          api.pointerdown(event, key, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(day, {
  root: "div",
  hours: "div",
  hour: "div",
  event: "div",
})

const Day = parts.Root

const DayHours = parts.Hours

const DayHour = parts.Hour

const DayEvent = parts.Event

function Example() {
  return (
    <Day>
      {({ plan }) => (
        <>
          <div data-slot="dayplan-head">
            <h3>Thursday</h3>
            <span>{Object.keys(plan).length} events</span>
          </div>
          <DayHours aria-label="Thursday, by the hour">
            {hours.map((hour) => (
              <DayHour key={hour} value={String(hour)}>
                <span data-slot="dayplan-time">{clock(hour)}</span>
                {Object.keys(plan)
                  .filter((event) => plan[event] === hour)
                  .map((event) => (
                    <DayEvent key={event} value={event}>
                      {events[event].title}
                    </DayEvent>
                  ))}
              </DayHour>
            ))}
          </DayHours>
        </>
      )}
    </Day>
  )
}

export { Example }
