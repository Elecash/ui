import * as React from "react"
import { bindScrollPicker } from "@ui-sdk/core"
import { Listbox, ListboxItem } from "@ui-sdk/react/listbox"

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

const days = Array.from({ length: 31 }, (_, index) => String(index + 1))

const years = Array.from({ length: 96 }, (_, index) => String(1930 + index))

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long" })

function daysIn(month: string, year: string) {
  return new Date(Number(year), months.indexOf(month) + 1, 0).getDate()
}

function Wheel({
  label,
  options,
  value,
  onValueChange,
  disabled,
}: {
  label: string
  options: string[]
  value: string
  onValueChange: (value: string) => void
  disabled?: (option: string) => boolean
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
    <div data-slot="birthdate-wheel">
      <Listbox
        ref={list}
        aria-label={label}
        keepInView={false}
        loop={false}
        value={value}
        onValueChange={(next) => next && onValueChange(next)}
      >
        {options.map((option) => (
          <ListboxItem
            key={option}
            value={option}
            disabled={disabled?.(option)}
          >
            {option}
          </ListboxItem>
        ))}
      </Listbox>
    </div>
  )
}

function Example() {
  const title = React.useId()
  const [month, setMonth] = React.useState("March")
  const [wanted, setWanted] = React.useState("31")
  const [year, setYear] = React.useState("1992")
  const length = daysIn(month, year)
  const day = String(Math.min(Number(wanted), length))
  const born = new Date(Number(year), months.indexOf(month), Number(day))
  return (
    <section data-slot="birthdate" aria-labelledby={title}>
      <header>
        <h3 id={title}>Date of Birth</h3>
        <span data-slot="hint">Born on a {weekday.format(born)}</span>
      </header>
      <div data-slot="birthdate-wheels">
        <Wheel
          label="Month"
          options={months}
          value={month}
          onValueChange={setMonth}
        />
        <Wheel
          label="Day"
          options={days}
          value={day}
          onValueChange={setWanted}
          disabled={(option) => Number(option) > length}
        />
        <Wheel
          label="Year"
          options={years}
          value={year}
          onValueChange={setYear}
        />
      </div>
    </section>
  )
}

export { Example }
