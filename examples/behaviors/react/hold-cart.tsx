import * as React from "react"
import { announce, bindRepeat, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  BeanIcon,
  CoffeeIcon,
  FunnelIcon,
  MinusIcon,
  PlusIcon,
} from "lucide-react"

const products = {
  mug: {
    name: "Stoneware Mug",
    price: 18,
    limit: 12,
    icon: CoffeeIcon,
  },
  beans: {
    name: "House Blend Beans",
    price: 14.5,
    limit: 6,
    icon: BeanIcon,
  },
  filters: {
    name: "Paper Filters",
    price: 6,
    limit: 24,
    icon: FunnelIcon,
  },
}

type Product = keyof typeof products

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

type BasketState = { quantities: Record<Product, number> }

function canStep(state: BasketState, product: Product, by: number) {
  const next = state.quantities[product] + by
  return next >= 1 && next <= products[product].limit
}

const basket = definePrimitive({
  name: "basket",
  state: (): BasketState => ({
    quantities: { mug: 2, beans: 1, filters: 3 },
  }),
  api: ({ store }) => ({
    step(product: Product, by: number) {
      const { quantities } = store.get()
      store.set({
        quantities: { ...quantities, [product]: quantities[product] + by },
      })
      return canStep(store.get(), product, by)
    },
  }),
  slots: (slot) => {
    const step = (by: number) =>
      slot<{ value: Product }>({
        props: { value: "string" },
        attrs: (state, { props }) => ({
          type: "button",
          "aria-disabled": canStep(state, props.value, by) ? undefined : "true",
        }),
        bind: (el, { api, props, store }) =>
          bindRepeat(el, {
            repeat: 80,
            disabled: () => !canStep(store.get(), props.value, by),
            onStep: () => api.step(props.value, by),
            onEnd: () => {
              const { name } = products[props.value]
              announce(`${name}: ${store.get().quantities[props.value]}`)
            },
          }),
      })
    return {
      root: slot<object, BasketState>({
        state: (state) => ({ quantities: state.quantities }),
      }),
      decrease: step(-1),
      increase: step(1),
    }
  },
})

const parts = createParts(basket, {
  root: "section",
  decrease: "button",
  increase: "button",
})

const Basket = parts.Root

const BasketDecrease = parts.Decrease

const BasketIncrease = parts.Increase

function Example() {
  const title = React.useId()
  const keys = Object.keys(products) as Product[]
  return (
    <Basket aria-labelledby={title}>
      {({ quantities }) => (
        <>
          <header>
            <h3 id={title}>Your Cart</h3>
            <span data-slot="hint">
              {keys.reduce((sum, key) => sum + quantities[key], 0)} items
            </span>
          </header>
          <ul>
            {keys.map((key) => {
              const { name, price, limit, icon: Icon } = products[key]
              return (
                <li key={key}>
                  <span data-slot="media">
                    <Icon aria-hidden="true" />
                  </span>
                  <div data-slot="basket-product">
                    <strong>{name}</strong>
                    <span data-slot="hint">
                      {quantities[key] === limit
                        ? `Limit of ${limit} per order`
                        : `${money.format(price)} each`}
                    </span>
                  </div>
                  <div
                    data-slot="basket-stepper"
                    role="group"
                    aria-label={`Quantity of ${name}`}
                  >
                    <BasketDecrease
                      value={key}
                      aria-label={`Remove one ${name}`}
                    >
                      <MinusIcon aria-hidden="true" />
                    </BasketDecrease>
                    <span>{quantities[key]}</span>
                    <BasketIncrease value={key} aria-label={`Add one ${name}`}>
                      <PlusIcon aria-hidden="true" />
                    </BasketIncrease>
                  </div>
                  <span data-slot="basket-price">
                    {money.format(price * quantities[key])}
                  </span>
                </li>
              )
            })}
          </ul>
          <footer>
            <span>Subtotal</span>
            <strong>
              {money.format(
                keys.reduce(
                  (sum, key) => sum + products[key].price * quantities[key],
                  0
                )
              )}
            </strong>
          </footer>
        </>
      )}
    </Basket>
  )
}

export { Example }
