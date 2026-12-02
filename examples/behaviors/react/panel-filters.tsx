import * as React from "react"
import { bindPanel, definePrimitive, hiddenAttrs } from "@ui-sdk/core"
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

const groups = [
  {
    value: "category",
    title: "Category",
    options: ["Shirts", "Trousers", "Jackets"],
  },
  {
    value: "color",
    title: "Color",
    options: ["Blue", "Green", "Sand", "Black"],
  },
  {
    value: "price",
    title: "Price",
    options: ["Under $50", "$50 to $100", "Over $100"],
  },
]

const colors: Record<string, string> = {
  Blue: "#4a74c9",
  Green: "#5d8a5e",
  Sand: "#d6c3a1",
  Black: "#2b2b2b",
}

const products = [
  { name: "Linen Shirt", category: "Shirts", color: "Sand", price: 48 },
  { name: "Oxford Shirt", category: "Shirts", color: "Blue", price: 56 },
  { name: "Flannel Shirt", category: "Shirts", color: "Green", price: 62 },
  { name: "Chino Trousers", category: "Trousers", color: "Sand", price: 68 },
  { name: "Wool Trousers", category: "Trousers", color: "Black", price: 120 },
  { name: "Denim Jacket", category: "Jackets", color: "Blue", price: 95 },
  { name: "Rain Jacket", category: "Jackets", color: "Green", price: 140 },
  { name: "Field Jacket", category: "Jackets", color: "Black", price: 160 },
]

const priceRange = (price: number) =>
  price < 50 ? "Under $50" : price <= 100 ? "$50 to $100" : "Over $100"

type ShopFiltersState = {
  open: string[]
  exiting: string[]
  opening: "mount" | "animate"
}

const without = (list: string[], value: string) =>
  list.filter((other) => other !== value)

const shopFilters = definePrimitive({
  name: "shop-filters",
  state: (): ShopFiltersState => ({
    open: ["category", "price"],
    exiting: [],
    opening: "mount",
  }),
  api: (context) => {
    const { store } = context
    return {
      toggle(value: string) {
        const { open, exiting } = store.get()
        store.set(
          open.includes(value)
            ? {
                open: without(open, value),
                exiting: [...exiting, value],
                opening: "animate",
              }
            : {
                open: [...open, value],
                exiting: without(exiting, value),
                opening: "animate",
              }
        )
      },
      trigger: (value: string) => context.element("trigger", value),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    trigger: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        type: "button",
        id: `${id}-${key}-title`,
        "aria-expanded": String(state.open.includes(key)),
        "aria-controls": `${id}-${key}-options`,
      }),
      press: ({ api, key }) => api.toggle(key),
    }),
    panel: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        id: `${id}-${key}-options`,
        ...hiddenAttrs(
          state.open.includes(key) || state.exiting.includes(key),
          false
        ),
      }),
      bind: (el, { api, key, store }) =>
        bindPanel(el, {
          size: (el, height) => el.style.setProperty("--panel-height", height),
          isOpen: () => store.get().open.includes(key),
          isExiting: () => store.get().exiting.includes(key),
          isFindable: () => false,
          opening: () => store.get().opening,
          reveal: () => {},
          trigger: () => api.trigger(key),
          subscribe: store.subscribe,
          settled: () => {},
          exited: () =>
            store.set({ exiting: without(store.get().exiting, key) }),
        }),
    }),
  }),
})

const parts = createParts(shopFilters, {
  root: "div",
  trigger: "button",
  panel: "div",
})

const ShopFilters = parts.Root

const ShopFiltersTrigger = parts.Trigger

const ShopFiltersPanel = parts.Panel

function Example() {
  const [chosen, setChosen] = React.useState<Record<string, string[]>>({
    category: [],
    color: [],
    price: [],
  })
  const total = Object.values(chosen).flat().length
  const matches = products.filter(
    (product) =>
      (!chosen.category.length || chosen.category.includes(product.category)) &&
      (!chosen.color.length || chosen.color.includes(product.color)) &&
      (!chosen.price.length || chosen.price.includes(priceRange(product.price)))
  )
  return (
    <div data-slot="shop-browse">
      <ShopFilters>
        <div data-slot="row">
          <h3>Filters</h3>
          <button
            type="button"
            data-size="sm"
            data-variant="ghost"
            aria-disabled={!total}
            onClick={() => setChosen({ category: [], color: [], price: [] })}
          >
            Clear All
          </button>
        </div>
        {groups.map((group) => (
          <div key={group.value}>
            <ShopFiltersTrigger value={group.value}>
              {group.title}
              {chosen[group.value].length > 0 && (
                <span data-slot="badge">{chosen[group.value].length}</span>
              )}
              <ChevronDownIcon aria-hidden="true" />
            </ShopFiltersTrigger>
            <ShopFiltersPanel value={group.value}>
              <CheckboxGroup
                aria-label={group.title}
                value={chosen[group.value]}
                onValueChange={(value) =>
                  setChosen({ ...chosen, [group.value]: value })
                }
              >
                {group.options.map((option) => (
                  <label data-slot="label" key={option}>
                    <Checkbox value={option}>
                      <CheckboxIndicator>
                        <CheckIcon aria-hidden="true" />
                      </CheckboxIndicator>
                    </Checkbox>
                    {group.value === "color" && (
                      <span
                        data-slot="swatch"
                        style={{ background: colors[option] }}
                      />
                    )}
                    {option}
                  </label>
                ))}
              </CheckboxGroup>
            </ShopFiltersPanel>
          </div>
        ))}
      </ShopFilters>
      <section data-slot="shop-browse-results" aria-label="Products">
        <p data-slot="hint" role="status">
          {matches.length === products.length
            ? `${products.length} products`
            : `${matches.length} of ${products.length} products`}
        </p>
        <ul>
          {matches.map((product) => (
            <li key={product.name}>
              <span
                data-slot="swatch"
                style={{ background: colors[product.color] }}
              />
              {product.name}
              <span data-slot="hint">${product.price}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

export { Example }
