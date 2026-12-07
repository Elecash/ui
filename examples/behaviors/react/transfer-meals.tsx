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
}

const dishes: Record<string, { name: string; minutes: number }> = {
  soup: { name: "Tomato soup", minutes: 25 },
  salad: { name: "Greek salad", minutes: 10 },
  tacos: { name: "Bean tacos", minutes: 20 },
  curry: { name: "Veggie curry", minutes: 40 },
  pasta: { name: "Lemon pasta", minutes: 15 },
  pizza: { name: "Pizza night", minutes: 35 },
}

const room = 2

const fits = (lists: TransferLists, dish: string, day: string) =>
  lists[day].filter((other) => other !== dish).length < room

type PlanState = {
  lists: TransferLists
  focused: string | null
  moving: TransferDraft | null
}

const plan = definePrimitive({
  name: "mealplan",
  state: (): PlanState => ({
    lists: {
      mon: ["soup", "salad"],
      tue: ["tacos"],
      wed: [],
      thu: ["curry", "pasta"],
      fri: ["pizza"],
    },
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const nearest = spatialMove()
    const week = Object.keys(days)
    const transfer = createTransfer<PlanState>(context, {
      key: "lists",
      draft: "moving",
      set: (value, details) => change("lists", value, details),
      order: () => week,
      accepts: (dish, day) => fits(store.get().lists, dish, day),
      label: (key) => dishes[key].name,
      listLabel: (day) => days[day],
      createAutoScroll: false,
    })
    return {
      roving: createRovingFocus<PlanState, { value: string }>(context, {
        slot: "dish",
        key: "focused",
        move: (event, group) => {
          const arrow =
            event.key.startsWith("Arrow") &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey
          return nearest(event, group) ?? (arrow ? group.from.key : undefined)
        },
      }),
      transfer,
      carry(event: KeyboardEvent, key: string) {
        const { moving } = store.get()
        const step =
          event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0
        if (
          !step ||
          moving?.key !== key ||
          !moving.keys.length ||
          moving.pointer
        ) {
          return false
        }
        const from = week.findIndex((day) => moving.lists[day].includes(key))
        if (moving.lists[week[from]].at(step < 0 ? 0 : -1) !== key) {
          return false
        }
        event.preventDefault()
        for (let to = from + step; week[to]; to += step) {
          const index = step < 0 ? moving.lists[week[to]].length : 0
          if (transfer.moveTo(week[to], index)) {
            break
          }
        }
        return true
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
      attrs: (state, { key }) => ({
        role: "listbox",
        "data-full":
          state.moving?.keys.length && !fits(state.lists, state.moving.key, key)
            ? ""
            : undefined,
      }),
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    dish: slot<{ value: string }>({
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
        keydown: (event, { el, api, key }) =>
          api.carry(event, key) ||
          api.transfer.keydown(event, key) ||
          api.roving.keydown(event, el!),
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

const parts = createParts(plan, { root: "div", day: "div", dish: "div" })

const Plan = parts.Root

const PlanDay = parts.Day

const PlanDish = parts.Dish

function Example() {
  return (
    <Plan aria-label="Dinner plan">
      {({ lists }) =>
        Object.keys(days).map((day) => (
          <div key={day} data-slot="mealplan-row">
            <div data-slot="mealplan-label">
              {days[day].slice(0, 3)}
              <span>
                {lists[day].length} of {room}
              </span>
            </div>
            <PlanDay value={day} aria-label={days[day]}>
              {lists[day].map((dish) => (
                <PlanDish key={dish} value={dish}>
                  <span data-slot="mealplan-name">{dishes[dish].name}</span>
                  <span data-slot="mealplan-time">
                    {dishes[dish].minutes} min
                  </span>
                </PlanDish>
              ))}
            </PlanDay>
          </div>
        ))
      }
    </Plan>
  )
}

export { Example }
