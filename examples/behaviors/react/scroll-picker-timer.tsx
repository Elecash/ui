import * as React from "react"
import {
  bindScrollPicker,
  createChange,
  createTypeahead,
  definePrimitive,
  isRTL,
  isTypeaheadKey,
  type ChangeDetails,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const minutes = Array.from({ length: 60 }, (_, index) => String(index + 1))

const presets = [
  { name: "Tea", minutes: "3" },
  { name: "Eggs", minutes: "7" },
  { name: "Pasta", minutes: "11" },
  { name: "Rice", minutes: "18" },
]

type TimerRulerReason = "scroll" | "item-press" | "list-navigation"

type TimerRulerOptions = {
  value?: string
  onValueChange?: (
    value: string,
    details: ChangeDetails<TimerRulerReason>
  ) => void
}

const timerRuler = definePrimitive({
  name: "timer-ruler",
  options: { value: "string", onValueChange: "callback" },
  controlled: ["value"],
  state: (options: TimerRulerOptions) => ({
    value: options.value ?? minutes[0],
  }),
  sync: (options) =>
    options.value === undefined ? {} : { value: options.value },
  api: (context) => {
    const change = createChange(context)
    const typeahead = createTypeahead()
    const choose = (value: string, reason: TimerRulerReason, event?: Event) =>
      change("value", value, { reason, event })
    return {
      choose,
      keydown(event: KeyboardEvent, el: HTMLElement) {
        const current = minutes.indexOf(context.store.get().value)
        const forward = isRTL(el) ? "ArrowLeft" : "ArrowRight"
        const back = isRTL(el) ? "ArrowRight" : "ArrowLeft"
        let next = -1
        if (event.key === back) {
          next = Math.max(current - 1, 0)
        } else if (event.key === forward) {
          next = Math.min(current + 1, minutes.length - 1)
        } else if (event.key === "Home") {
          next = 0
        } else if (event.key === "End") {
          next = minutes.length - 1
        } else if (isTypeaheadKey(event)) {
          next = typeahead(event.key, minutes, current)
        }
        if (next !== -1) {
          event.preventDefault()
          choose(minutes[next], "list-navigation", event)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    list: slot({
      role: "listbox",
      keys: ["ArrowLeft", "ArrowRight", "Home", "End", "typeahead"],
      attrs: (state, { id }) => ({
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-activedescendant": `${id}-tick-${state.value}`,
      }),
      on: {
        keydown: (event, { el, api }) => api.keydown(event, el!),
      },
      bind: (el, { api }) =>
        bindScrollPicker(el, {
          onSelect: (index, { event }) =>
            api.choose(minutes[index], "scroll", event),
        }),
    }),
    tick: slot<{ value: string }>({
      role: "option",
      focus: "active-descendant",
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        id: `${id}-tick-${key}`,
        "aria-selected": String(state.value === key),
      }),
      press: ({ api, key }, event) => api.choose(key, "item-press", event),
    }),
  }),
})

const parts = createParts(timerRuler, {
  root: "div",
  list: "div",
  tick: "div",
})

const TimerRuler = parts.Root

const TimerRulerList = parts.List

const TimerRulerTick = parts.Tick

function Example() {
  const title = React.useId()
  const [length, setLength] = React.useState("18")
  return (
    <section data-slot="kitchen-timer" aria-labelledby={title}>
      <header>
        <h3 id={title}>Timer</h3>
        <span data-slot="hint">Up to an hour</span>
      </header>
      <p data-slot="kitchen-timer-length">
        <strong>{length}</strong> min
      </p>
      <TimerRuler value={length} onValueChange={setLength}>
        <TimerRulerList aria-label="Minutes">
          {minutes.map((minute) => (
            <TimerRulerTick key={minute} value={minute}>
              {minute}
            </TimerRulerTick>
          ))}
        </TimerRulerList>
      </TimerRuler>
      <footer role="group" aria-label="Presets">
        {presets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            data-size="sm"
            aria-pressed={preset.minutes === length}
            onClick={() => setLength(preset.minutes)}
          >
            {preset.name}
          </button>
        ))}
      </footer>
    </section>
  )
}

export { Example }
