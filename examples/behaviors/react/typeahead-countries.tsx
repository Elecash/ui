import * as React from "react"
import {
  createRovingFocus,
  createTypeahead,
  definePrimitive,
  isTypeaheadKey,
  labelOf,
  selects,
} from "@ui-sdk/core"
import { Field, FieldControl, FieldLabel } from "@ui-sdk/react/field"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const countries: Record<string, { days: string; cost: number }> = {
  Argentina: { days: "9 to 12 days", cost: 24 },
  Australia: { days: "8 to 11 days", cost: 22 },
  Austria: { days: "4 to 6 days", cost: 12 },
  Belgium: { days: "4 to 6 days", cost: 12 },
  Brazil: { days: "9 to 12 days", cost: 24 },
  Canada: { days: "5 to 7 days", cost: 14 },
  Chile: { days: "9 to 12 days", cost: 24 },
  Denmark: { days: "4 to 6 days", cost: 12 },
  Egypt: { days: "7 to 10 days", cost: 18 },
  Finland: { days: "5 to 7 days", cost: 14 },
  France: { days: "3 to 5 days", cost: 10 },
  Germany: { days: "3 to 5 days", cost: 10 },
  Greece: { days: "5 to 7 days", cost: 14 },
  India: { days: "7 to 10 days", cost: 18 },
  Ireland: { days: "4 to 6 days", cost: 12 },
  Italy: { days: "4 to 6 days", cost: 12 },
  Japan: { days: "6 to 8 days", cost: 16 },
  Kenya: { days: "8 to 11 days", cost: 22 },
  Mexico: { days: "6 to 8 days", cost: 16 },
  Netherlands: { days: "3 to 5 days", cost: 10 },
  "New Zealand": { days: "9 to 12 days", cost: 24 },
  Norway: { days: "5 to 7 days", cost: 14 },
  Portugal: { days: "4 to 6 days", cost: 12 },
  "South Africa": { days: "8 to 11 days", cost: 22 },
  "South Korea": { days: "6 to 8 days", cost: 16 },
  Spain: { days: "4 to 6 days", cost: 12 },
  Sweden: { days: "5 to 7 days", cost: 14 },
  Switzerland: { days: "4 to 6 days", cost: 12 },
}

type ShipToState = { country: string; focused: string | null }

type CountryProps = { value: string }

const shipTo = definePrimitive({
  name: "ship-to",
  state: (): ShipToState => ({ country: "Australia", focused: null }),
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<ShipToState, CountryProps>(context, {
      slot: "country",
      key: "focused",
      remember: false,
      preferred: (item) => item.key === store.get().country,
      claims: (state, item) => item.key === state.country,
    })
    const typeahead = createTypeahead()
    const choose = (country: string) => store.set({ country })
    return {
      roving,
      choose,
      keydown(event: KeyboardEvent, el: HTMLElement) {
        const moved = roving.keydown(event, el)
        if (moved) {
          choose(moved.key)
          return
        }
        if (!isTypeaheadKey(event)) {
          return
        }
        event.preventDefault()
        const items = roving.items()
        const index = typeahead(
          event.key,
          items.map((item) => labelOf(item.el)),
          items.findIndex((item) => item.el === el)
        )
        if (index !== -1) {
          roving.focus(items[index].key)
          choose(items[index].key)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    list: slot({ attrs: () => ({ role: "listbox" }) }),
    country: slot<CountryProps>({
      props: { value: "string" },
      selects: selects({
        country: ({ key }) => [key],
        focused: ({ key }) => [key, null],
      }),
      attrs: (state, part) => ({
        role: "option",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-selected": String(state.country === part.key),
      }),
      press: ({ api, key }) => api.choose(key),
      on: { keydown: (event, { el, api }) => api.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    summary: slot<object, { country: string }>({
      state: (state) => ({ country: state.country }),
    }),
  }),
})

const parts = createParts(shipTo, {
  root: "form",
  list: "div",
  country: "div",
  summary: "dl",
})

const ShipTo = parts.Root

const ShipToList = parts.List

const ShipToCountry = parts.Country

const ShipToSummary = parts.Summary

function Example() {
  const label = React.useId()
  return (
    <ShipTo onSubmit={(event) => event.preventDefault()}>
      <Field>
        <FieldLabel>Full name</FieldLabel>
        <FieldControl defaultValue="Sam Rivera" autoComplete="off" />
      </Field>
      <div data-slot="ship-to-field">
        <div data-slot="label" id={label}>
          Country
        </div>
        <ShipToList aria-labelledby={label}>
          {Object.keys(countries).map((country) => (
            <ShipToCountry key={country} value={country}>
              {country}
              <CheckIcon aria-hidden="true" />
            </ShipToCountry>
          ))}
        </ShipToList>
      </div>
      <ShipToSummary>
        {({ country }) => (
          <>
            <div>
              <dt>Delivery</dt>
              <dd>{countries[country].days}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>${countries[country].cost}.00</dd>
            </div>
          </>
        )}
      </ShipToSummary>
    </ShipTo>
  )
}

export { Example }
