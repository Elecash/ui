import * as React from "react"
import { bindScrollPicker } from "@ui-sdk/core"
import { Listbox, ListboxItem } from "@ui-sdk/react/listbox"
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle"

const hours = Array.from({ length: 12 }, (_, index) => String(index + 1))

const minutes = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0")
)

const periods = ["AM", "PM"]

const days = [
  { value: "mon", name: "Monday" },
  { value: "tue", name: "Tuesday" },
  { value: "wed", name: "Wednesday" },
  { value: "thu", name: "Thursday" },
  { value: "fri", name: "Friday" },
  { value: "sat", name: "Saturday" },
  { value: "sun", name: "Sunday" },
]

function repeats(on: string[]) {
  const picked = days.filter((day) => on.includes(day.value))
  const values = picked.map((day) => day.value).join(" ")
  if (picked.length === 0) {
    return "Once"
  }
  if (picked.length === 7) {
    return "Every day"
  }
  if (values === "mon tue wed thu fri") {
    return "Weekdays"
  }
  if (values === "sat sun") {
    return "Weekends"
  }
  return picked.map((day) => day.name.slice(0, 3)).join(", ")
}

function Wheel({
  label,
  options,
  value,
  onValueChange,
}: {
  label: string
  options: string[]
  value: string
  onValueChange: (value: string) => void
}) {
  const list = React.useRef<HTMLDivElement>(null)
  const select = React.useEffectEvent((index: number) =>
    onValueChange(options[index])
  )

  React.useLayoutEffect(
    () =>
      bindScrollPicker(list.current!, { onSelect: (index) => select(index) }),
    []
  )

  return (
    <div data-slot="alarm-wheel">
      <Listbox
        ref={list}
        aria-label={label}
        keepInView={false}
        loop={false}
        value={value}
        onValueChange={(next) => next && onValueChange(next)}
      >
        {options.map((option) => (
          <ListboxItem key={option} value={option}>
            {option}
          </ListboxItem>
        ))}
      </Listbox>
    </div>
  )
}

function Example() {
  const title = React.useId()
  const [hour, setHour] = React.useState("7")
  const [minute, setMinute] = React.useState("30")
  const [period, setPeriod] = React.useState("AM")
  const [repeat, setRepeat] = React.useState([
    "mon",
    "tue",
    "wed",
    "thu",
    "fri",
  ])
  return (
    <section data-slot="alarm" aria-labelledby={title}>
      <header>
        <h3 id={title}>Wake Up</h3>
        <span data-slot="hint">{repeats(repeat)}</span>
      </header>
      <div data-slot="alarm-time" role="group" aria-label="Time">
        <Wheel
          label="Hour"
          options={hours}
          value={hour}
          onValueChange={setHour}
        />
        <span aria-hidden="true">:</span>
        <Wheel
          label="Minute"
          options={minutes}
          value={minute}
          onValueChange={setMinute}
        />
        <Wheel
          label="AM or PM"
          options={periods}
          value={period}
          onValueChange={setPeriod}
        />
      </div>
      <footer>
        <ToggleGroup
          multiple
          aria-label="Repeat"
          value={repeat}
          onValueChange={setRepeat}
        >
          {days.map((day) => (
            <Toggle key={day.value} value={day.value} aria-label={day.name}>
              {day.name[0]}
            </Toggle>
          ))}
        </ToggleGroup>
      </footer>
    </section>
  )
}

export { Example }
