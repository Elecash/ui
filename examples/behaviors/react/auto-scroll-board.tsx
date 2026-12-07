import * as React from "react"
import {
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  spatialMove,
  type TransferDraft,
  type TransferLists,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const days: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
}

const tasks: Record<string, { title: string; kind: string }> = {
  plants: { title: "Water the plants", kind: "Home" },
  standup: { title: "Team standup", kind: "Work" },
  menu: { title: "Plan the menu", kind: "Home" },
  plumber: { title: "Call the plumber", kind: "Errand" },
  swim: { title: "Swim practice", kind: "Health" },
  report: { title: "Send the report", kind: "Work" },
  groceries: { title: "Grocery run", kind: "Errand" },
  piano: { title: "Piano lesson", kind: "Fun" },
  laundry: { title: "Laundry", kind: "Home" },
  dentist: { title: "Dentist", kind: "Health" },
  bills: { title: "Pay the bills", kind: "Errand" },
  kitchen: { title: "Clean the kitchen", kind: "Home" },
  movie: { title: "Movie night", kind: "Fun" },
  market: { title: "Farmers market", kind: "Errand" },
  ride: { title: "Bike ride", kind: "Health" },
  prep: { title: "Meal prep", kind: "Home" },
}

type WeekState = {
  lists: TransferLists
  focused: string | null
  moving: TransferDraft | null
}

const week = definePrimitive({
  name: "weekplan",
  state: (): WeekState => ({
    lists: {
      mon: ["plants", "standup", "menu", "plumber", "swim", "report"],
      tue: ["groceries", "piano"],
      wed: ["laundry", "dentist"],
      thu: ["bills"],
      fri: ["kitchen", "movie"],
      sat: ["market", "ride"],
      sun: ["prep"],
    },
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      roving: createRovingFocus<WeekState, { value: string }>(context, {
        slot: "task",
        key: "focused",
        move: spatialMove(),
      }),
      transfer: createTransfer<WeekState>(context, {
        key: "lists",
        draft: "moving",
        set: (value, details) => change("lists", value, details),
        order: () => Object.keys(days),
        label: (key) => tasks[key].title,
        listLabel: (list) => days[list],
        createAutoScroll: { edge: 40, speed: 12 },
      }),
      reveal() {
        requestAnimationFrame(() =>
          context
            .element("task", context.store.get().focused ?? undefined)
            ?.scrollIntoView({ block: "nearest", inline: "nearest" })
        )
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { lists: TransferLists }>({
      state: (state, { api }) => ({ lists: api.transfer.lists(state) }),
      attrs: () => ({ role: "group" }),
    }),
    day: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ role: "listbox" }),
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    task: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-selected": String(part.api.transfer.moving(state, part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": part.api.transfer.dragging(state, part.key)
          ? ""
          : undefined,
        style: "touch-action:none;user-select:none",
      }),
      on: {
        keydown: (event, { el, api, key }) => {
          if (
            api.transfer.keydown(event, key) ||
            api.roving.keydown(event, el!)
          ) {
            api.reveal()
          }
        },
        pointerdown: (event, { api, key }) =>
          api.transfer.pointerdown(event, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.transfer.bindItem(el, part.key),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
  }),
})

const parts = createParts(week, { root: "div", day: "div", task: "div" })

const Week = parts.Root

const WeekDay = parts.Day

const WeekTask = parts.Task

function Example() {
  return (
    <Week aria-label="Week plan">
      {({ lists }) =>
        Object.keys(days).map((day) => (
          <div key={day} data-slot="weekplan-column">
            <div data-slot="weekplan-head">
              {days[day]}
              <span>{lists[day].length}</span>
            </div>
            <WeekDay value={day} aria-label={days[day]}>
              {lists[day].map((task) => (
                <WeekTask key={task} value={task}>
                  <span data-slot="weekplan-title">{tasks[task].title}</span>
                  <span data-slot="weekplan-kind">{tasks[task].kind}</span>
                </WeekTask>
              ))}
            </WeekDay>
          </div>
        ))
      }
    </Week>
  )
}

export { Example }
