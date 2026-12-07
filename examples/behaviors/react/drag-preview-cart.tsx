import * as React from "react"
import {
  announce,
  bindDrag,
  bindDragPreview,
  createChange,
  definePrimitive,
  dragThreshold,
  type DragPreview,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import {
  CakeSliceIcon,
  CoffeeIcon,
  CookieIcon,
  CroissantIcon,
  type LucideIcon,
} from "lucide-react"

const menu: Record<string, { name: string; price: number; icon: LucideIcon }> =
  {
    croissant: { name: "Croissant", price: 3.5, icon: CroissantIcon },
    cookie: { name: "Cookie", price: 2, icon: CookieIcon },
    cake: { name: "Cake slice", price: 4.5, icon: CakeSliceIcon },
    coffee: { name: "Coffee", price: 3, icon: CoffeeIcon },
  }

const dollars = (amount: number) => `$${amount.toFixed(2)}`

type ShopState = {
  cart: Record<string, number>
  dragging: string | null
  over: boolean
}

const shop = definePrimitive({
  name: "shopfront",
  state: (): ShopState => ({ cart: {}, dragging: null, over: false }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())
    const add = (
      key: string,
      details: { reason: "drag" | "item-press"; event?: Event }
    ) => {
      const { cart } = store.get()
      const count = (cart[key] ?? 0) + 1
      if (change("cart", { ...cart, [key]: count }, details)) {
        announce(`${menu[key].name} added. ${count} in the cart.`)
      }
    }
    return {
      add,
      clear(event?: Event) {
        if (
          Object.keys(store.get().cart).length &&
          change("cart", {}, { reason: "item-press", event })
        ) {
          announce("Cart cleared.")
        }
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        let preview: DragPreview | undefined
        stop?.()
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, {
              x: event.clientX,
              y: event.clientY,
            })
            store.set({ dragging: key })
          },
          onMove: ({ x, y }) => {
            const box = context.element("cart")!.getBoundingClientRect()
            const over =
              x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
            preview?.move(x, y)
            preview?.el.toggleAttribute("data-over", over)
            store.set({ over })
          },
          onEnd: (end, canceled) => {
            const { over } = store.get()
            stop?.()
            if (over && !canceled) {
              add(key, { reason: "drag", event: end })
            }
          },
        })
        stop = () => {
          release()
          preview?.remove()
          stop = undefined
          if (preview) {
            store.set({ dragging: null, over: false })
          }
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { cart: Record<string, number> }>({
      state: (state) => ({ cart: state.cart }),
    }),
    product: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        "data-dragging": state.dragging === key ? "" : undefined,
        style: "touch-action:none;user-select:none",
      }),
      on: {
        pointerdown: (event, { el, api, key }) =>
          api.pointerdown(event, key, el!),
      },
    }),
    add: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => ({
        type: "button",
        "aria-label": `Add ${menu[key].name} to Cart`,
      }),
      press: ({ api, key }, event) =>
        api.add(key, { reason: "item-press", event }),
    }),
    cart: slot({
      attrs: (state) => ({
        "aria-label": "Cart",
        "data-over": state.over ? "" : undefined,
      }),
    }),
    clear: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": Object.keys(state.cart).length ? undefined : "true",
      }),
      press: ({ api }, event) => api.clear(event),
    }),
  }),
})

const parts = createParts(shop, {
  root: "div",
  product: "div",
  add: "button",
  cart: "section",
  clear: "button",
})

const Shop = parts.Root

const ShopProduct = parts.Product

const ShopAdd = parts.Add

const ShopCart = parts.Cart

const ShopClear = parts.Clear

function Example() {
  return (
    <Shop>
      {({ cart }) => {
        const lines = Object.entries(cart)
        const total = lines.reduce(
          (sum, [key, count]) => sum + menu[key].price * count,
          0
        )
        return (
          <>
            <ul data-slot="shopfront-menu" aria-label="Bakery">
              {Object.entries(menu).map(
                ([key, { name, price, icon: Icon }]) => (
                  <li key={key}>
                    <ShopProduct value={key}>
                      <span data-slot="shopfront-picture">
                        <Icon aria-hidden="true" />
                      </span>
                      {name}
                      <span data-slot="hint">{dollars(price)}</span>
                    </ShopProduct>
                    <ShopAdd value={key} render={<Button data-size="sm" />}>
                      Add to Cart
                    </ShopAdd>
                  </li>
                )
              )}
            </ul>
            <ShopCart>
              <div data-slot="shopfront-head">
                <h3>Cart</h3>
                <ShopClear
                  render={<Button data-size="sm" data-variant="ghost" />}
                >
                  Clear
                </ShopClear>
              </div>
              {lines.length ? (
                <ul>
                  {lines.map(([key, count]) => (
                    <li key={key}>
                      {menu[key].name}
                      <span data-slot="hint">× {count}</span>
                      <span>{dollars(menu[key].price * count)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p data-slot="hint">Drag something here.</p>
              )}
              <div data-slot="shopfront-total">
                Total
                <span>{dollars(total)}</span>
              </div>
            </ShopCart>
          </>
        )
      }}
    </Shop>
  )
}

export { Example }
