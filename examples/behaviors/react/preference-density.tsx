import * as React from "react"
import {
  createLocalStorage,
  createPreference,
  createRovingFocus,
  definePrimitive,
} from "@ui-sdk/core"
import { Preferences } from "@ui-sdk/react/preferences"
import { createParts } from "@ui-sdk/react/primitive"

const rows = [
  {
    number: "INV-1042",
    customer: "Ana's Cafe",
    due: "Mar 4",
    status: "Paid",
    amount: "$1,240.00",
  },
  {
    number: "INV-1043",
    customer: "Leo's Books",
    due: "Mar 9",
    status: "Paid",
    amount: "$386.50",
  },
  {
    number: "INV-1044",
    customer: "Fern & Petal",
    due: "Mar 12",
    status: "Overdue",
    amount: "$920.00",
  },
  {
    number: "INV-1045",
    customer: "Hill Cycles",
    due: "Mar 18",
    status: "Sent",
    amount: "$2,105.75",
  },
  {
    number: "INV-1046",
    customer: "Mia's Dental",
    due: "Mar 22",
    status: "Draft",
    amount: "$640.00",
  },
]

const densities = [
  { value: "compact", label: "Compact" },
  { value: "cozy", label: "Cozy" },
  { value: "roomy", label: "Roomy" },
] as const

const density = createPreference({
  values: densities.map((option) => option.value),
  defaultValue: "cozy",
  attribute: "data-table-density",
  storage: createLocalStorage("ui-sdk-table-density"),
})

type Density = (typeof density.values)[number]

type InvoicesState = {
  density: typeof density.initialState
  focused: string | null
}

const invoices = definePrimitive({
  name: "invoices",
  state: (): InvoicesState => ({
    density: density.initialState,
    focused: null,
  }),
  api: (context) => {
    const roving = createRovingFocus<InvoicesState, { value: string }>(
      context,
      {
        slot: "option",
        key: "focused",
        orientation: () => "both",
        loop: () => true,
        remember: false,
        preferred: (option) => option.key === context.store.get().density.value,
        claims: (state, option) => option.key === state.density.value,
      }
    )
    return {
      roving,
      keydown(event: KeyboardEvent, el: HTMLElement) {
        const moved = roving.keydown(event, el)
        if (moved) {
          density.set(moved.key as Density, {
            reason: "list-navigation",
            event,
          })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      bind: (_el, part) => density.follow(part.store, "density"),
    }),
    picker: slot({
      attrs: () => ({ role: "radiogroup" }),
    }),
    option: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        role: "radio",
        "aria-checked": String(state.density.value === part.key),
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      press: ({ key }, event) =>
        density.set(key as Density, { reason: "item-press", event }),
      on: {
        keydown: (event, { el, api }) => api.keydown(event, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(invoices, {
  root: "div",
  picker: "div",
  option: "button",
})

const Invoices = parts.Root

const InvoicesPicker = parts.Picker

const InvoicesOption = parts.Option

function Example() {
  return (
    <Preferences preferences={[density]}>
      <Invoices>
        <div data-slot="controls">
          <h3>Invoices</h3>
          <InvoicesPicker aria-label="Row density">
            {densities.map((option) => (
              <InvoicesOption key={option.value} value={option.value}>
                {option.label}
              </InvoicesOption>
            ))}
          </InvoicesPicker>
        </div>
        <table aria-label="Invoices">
          <thead>
            <tr>
              <th scope="col">Customer</th>
              <th scope="col">Due</th>
              <th scope="col">Status</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.number}>
                <td>
                  <span data-slot="invoices-customer">{row.customer}</span>
                  <span data-slot="hint">{row.number}</span>
                </td>
                <td>{row.due}</td>
                <td>
                  <span data-slot="badge" data-status={row.status}>
                    {row.status}
                  </span>
                </td>
                <td>{row.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Invoices>
    </Preferences>
  )
}

export {
  density,
  Example,
  Invoices,
  invoices,
  InvoicesOption,
  InvoicesPicker,
  type InvoicesState,
}
