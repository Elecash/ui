import * as React from "react"
import { bindPanel, definePrimitive } from "@ui-sdk/core"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { createParts } from "@ui-sdk/react/primitive"
import { ChevronDownIcon } from "lucide-react"

const items = [
  { name: "Canvas Tote", quantity: 1, price: 38, color: "#d6c3a1" },
  { name: "Ceramic Mug", quantity: 2, price: 18, color: "#7f9fc4" },
  { name: "Wool Blanket", quantity: 1, price: 90, color: "#b86f52" },
]

const codes: Record<string, number> = { WELCOME10: 0.1 }

const money = (amount: number) => `$${amount.toFixed(2)}`

const subtotal = items.reduce(
  (sum, item) => sum + item.price * item.quantity,
  0
)

type OrderSummaryState = {
  open: string[]
  exiting: string[]
  promo: string | null
  invalid: boolean
}

const without = (list: string[], value: string) =>
  list.filter((other) => other !== value)

const orderSummary = definePrimitive({
  name: "order-summary",
  state: (): OrderSummaryState => ({
    open: [],
    exiting: [],
    promo: null,
    invalid: false,
  }),
  api: (context) => {
    const { store } = context
    const close = (value: string) => {
      const { open, exiting } = store.get()
      if (open.includes(value)) {
        store.set({
          open: without(open, value),
          exiting: [...exiting, value],
        })
      }
    }
    return {
      close,
      toggle(value: string) {
        const { open, exiting } = store.get()
        if (open.includes(value)) {
          close(value)
          return
        }
        store.set({
          open: [...open, value],
          exiting: without(exiting, value),
          invalid: false,
        })
      },
      apply(code: string) {
        const promo = code.trim().toUpperCase()
        if (!(promo in codes)) {
          store.set({ invalid: true })
          return
        }
        store.set({ promo, invalid: false })
        close("promo")
      },
      settled(value: string, open: boolean) {
        if (open && value === "promo") {
          context.element("code")?.querySelector("input")?.focus()
        }
      },
      trigger: (value: string) => context.element("trigger", value),
    }
  },
  slots: (slot) => ({
    root: slot<
      object,
      { open: string[]; promo: string | null; invalid: boolean }
    >({
      state: (state) => ({
        open: state.open,
        promo: state.promo,
        invalid: state.invalid,
      }),
    }),
    trigger: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        type: "button",
        "aria-expanded": String(state.open.includes(key)),
        "aria-controls": `${id}-${key}`,
      }),
      press: ({ api, key }) => api.toggle(key),
    }),
    panel: slot<{ value: string }>({
      props: { value: "string" },
      present: (state, { key }) =>
        state.open.includes(key) || state.exiting.includes(key),
      attrs: (_state, { id, key }) => ({ id: `${id}-${key}` }),
      on: {
        keydown: (event, { api, key }) => {
          if (event.key === "Escape") {
            api.close(key)
          }
        },
      },
      bind: (el, { api, key, store }) =>
        bindPanel(el, {
          size: (el, height) => el.style.setProperty("--panel-height", height),
          isOpen: () => store.get().open.includes(key),
          isExiting: () => store.get().exiting.includes(key),
          isFindable: () => false,
          opening: () => "animate",
          reveal: () => {},
          trigger: () => api.trigger(key),
          subscribe: store.subscribe,
          settled: (open) => api.settled(key, open),
          exited: () =>
            store.set({ exiting: without(store.get().exiting, key) }),
        }),
    }),
    code: slot({
      on: {
        submit: (event, { el, api }) => {
          event.preventDefault()
          api.apply(String(new FormData(el as HTMLFormElement).get("code")))
        },
      },
    }),
  }),
})

const parts = createParts(orderSummary, {
  root: "div",
  trigger: "button",
  panel: "div",
  code: "form",
})

const OrderSummary = parts.Root

const OrderSummaryTrigger = parts.Trigger

const OrderSummaryPanel = parts.Panel

const OrderSummaryCode = parts.Code

function Example() {
  return (
    <OrderSummary>
      {({ promo, invalid }) => {
        const discount = promo ? subtotal * codes[promo] : 0
        return (
          <>
            <h3>Order summary</h3>
            <OrderSummaryTrigger value="items">
              {items.length} Items
              <ChevronDownIcon aria-hidden="true" />
            </OrderSummaryTrigger>
            <OrderSummaryPanel value="items">
              <ul>
                {items.map((item) => (
                  <li key={item.name}>
                    <span
                      data-slot="swatch"
                      style={{ background: item.color }}
                    />
                    <span data-slot="stack">
                      {item.name}
                      <span data-slot="hint">Qty {item.quantity}</span>
                    </span>
                    {money(item.price * item.quantity)}
                  </li>
                ))}
              </ul>
            </OrderSummaryPanel>
            <dl>
              <div>
                <dt>Subtotal</dt>
                <dd>{money(subtotal)}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>Free</dd>
              </div>
              {promo && (
                <div>
                  <dt>Discount ({promo})</dt>
                  <dd>−{money(discount)}</dd>
                </div>
              )}
              <div data-slot="order-summary-total">
                <dt>Total</dt>
                <dd>{money(subtotal - discount)}</dd>
              </div>
            </dl>
            <OrderSummaryTrigger value="promo" data-variant="link">
              {promo ? "Change Promo Code" : "Add Promo Code"}
            </OrderSummaryTrigger>
            <OrderSummaryPanel value="promo">
              <OrderSummaryCode>
                <Field name="code" invalid={invalid}>
                  <FieldLabel>Promo code</FieldLabel>
                  <div data-slot="row">
                    <Input autoComplete="off" placeholder="WELCOME10" />
                    <button type="submit">Apply</button>
                  </div>
                  <FieldDescription>Try WELCOME10.</FieldDescription>
                  <FieldError>That code isn't valid.</FieldError>
                </Field>
              </OrderSummaryCode>
            </OrderSummaryPanel>
          </>
        )
      }}
    </OrderSummary>
  )
}

export { Example }
