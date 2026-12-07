import * as React from "react"
import { bindLayer, definePrimitive, keepFocus } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import { XIcon } from "lucide-react"

type Status = "Paid" | "Shipped" | "Refunded"

const orders: {
  id: string
  customer: string
  placed: string
  status: Status
  items: { name: string; price: number }[]
}[] = [
  {
    id: "1048",
    customer: "Maya",
    placed: "Today at 9:41",
    status: "Paid",
    items: [
      { name: "Linen shirt", price: 48 },
      { name: "Canvas tote", price: 24 },
    ],
  },
  {
    id: "1047",
    customer: "Leo",
    placed: "Today at 8:15",
    status: "Paid",
    items: [
      { name: "Rain jacket", price: 96 },
      { name: "Wool beanie", price: 22 },
    ],
  },
  {
    id: "1046",
    customer: "Priya",
    placed: "Yesterday at 17:02",
    status: "Shipped",
    items: [{ name: "Desk lamp", price: 64 }],
  },
  {
    id: "1045",
    customer: "Sam",
    placed: "Yesterday at 11:30",
    status: "Shipped",
    items: [
      { name: "Ceramic mug", price: 18 },
      { name: "Pour-over set", price: 42 },
      { name: "Coffee beans", price: 16 },
    ],
  },
  {
    id: "1044",
    customer: "Ada",
    placed: "Monday at 14:20",
    status: "Refunded",
    items: [{ name: "Running shoes", price: 120 }],
  },
  {
    id: "1043",
    customer: "Noah",
    placed: "Monday at 10:05",
    status: "Shipped",
    items: [
      { name: "Notebook", price: 12 },
      { name: "Fountain pen", price: 36 },
    ],
  },
]

type OrdersState = {
  open: string | null
  statuses: Record<string, Status>
}

const orderList = definePrimitive({
  name: "orders",
  state: (): OrdersState => ({
    open: null,
    statuses: Object.fromEntries(
      orders.map((order) => [order.id, order.status])
    ),
  }),
  api: (context) => {
    const { store } = context
    const row = () => {
      const { open } = store.get()
      return open ? context.element("order", open) : undefined
    }
    return {
      row,
      toggle: (key: string) =>
        store.set({ open: store.get().open === key ? null : key }),
      close() {
        const trigger = row()
        store.set({ open: null })
        keepFocus(() => trigger)
      },
      ship() {
        const { open, statuses } = store.get()
        if (open && statuses[open] === "Paid") {
          store.set({ statuses: { ...statuses, [open]: "Shipped" } })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, OrdersState>({
      state: (state) => ({ open: state.open, statuses: state.statuses }),
    }),
    order: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key, id }) => ({
        type: "button",
        "aria-haspopup": "dialog",
        "aria-expanded": String(state.open === key),
        "aria-controls": state.open === key ? `${id}-details` : undefined,
      }),
      press: ({ api, key }) => api.toggle(key),
    }),
    details: slot({
      present: (state) => state.open !== null,
      attrs: (state, { id }) => ({
        id: `${id}-details`,
        role: "dialog",
        "aria-label": `Order ${state.open}`,
      }),
      bind: (el, { api }) => {
        el.querySelector("button")?.focus({ preventScroll: true })
        return bindLayer(el, {
          contains: (target) => !!api.row()?.contains(target),
          onDismiss: () => api.close(),
        })
      },
    }),
    close: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.close(),
    }),
    ship: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled":
          state.open && state.statuses[state.open] === "Paid"
            ? undefined
            : "true",
      }),
      press: ({ api }) => api.ship(),
    }),
  }),
})

const parts = createParts(orderList, {
  root: "section",
  order: "button",
  details: "div",
  close: "button",
  ship: "button",
})

const Orders = parts.Root

const OrdersOrder = parts.Order

const OrdersDetails = parts.Details

const OrdersClose = parts.Close

const OrdersShip = parts.Ship

function price(amount: number) {
  return `$${amount.toFixed(2)}`
}

function total(order: (typeof orders)[number]) {
  return order.items.reduce((sum, item) => sum + item.price, 0)
}

function Example() {
  return (
    <Orders aria-label="Orders">
      {({ open, statuses }) => {
        const shown = orders.find((order) => order.id === open)
        return (
          <>
            <header>
              <h3>Orders</h3>
              <span data-slot="hint">{orders.length} this week</span>
            </header>
            <ul>
              {orders.map((order) => (
                <li key={order.id}>
                  <OrdersOrder value={order.id}>
                    <span>#{order.id}</span>
                    <span>{order.customer}</span>
                    <span data-slot="badge" data-status={statuses[order.id]}>
                      {statuses[order.id]}
                    </span>
                    <span>{price(total(order))}</span>
                  </OrdersOrder>
                </li>
              ))}
            </ul>
            <OrdersDetails>
              {shown && (
                <>
                  <header>
                    <h3>Order #{shown.id}</h3>
                    <OrdersClose
                      render={<Button data-variant="ghost" data-size="sm" />}
                      aria-label="Close"
                    >
                      <XIcon aria-hidden="true" />
                    </OrdersClose>
                  </header>
                  <span data-slot="hint">
                    {shown.customer} · {shown.placed}
                  </span>
                  <ul>
                    {shown.items.map((item) => (
                      <li key={item.name}>
                        <span>{item.name}</span>
                        <span>{price(item.price)}</span>
                      </li>
                    ))}
                    <li>
                      <strong>Total</strong>
                      <strong>{price(total(shown))}</strong>
                    </li>
                  </ul>
                  <dl>
                    <dt>Status</dt>
                    <dd>
                      <span data-slot="badge" data-status={statuses[shown.id]}>
                        {statuses[shown.id]}
                      </span>
                    </dd>
                  </dl>
                  <OrdersShip render={<Button data-variant="solid" />}>
                    Mark as Shipped
                  </OrdersShip>
                </>
              )}
            </OrdersDetails>
          </>
        )
      }}
    </Orders>
  )
}

export { Example }
