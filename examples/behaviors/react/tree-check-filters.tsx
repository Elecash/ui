import * as React from "react"
import {
  createFocusRecovery,
  createTreeCollection,
  definePrimitive,
  toggleTreeChecked,
  treeCheckedStates,
  treeDataNodes,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import {
  CheckIcon,
  FootprintsIcon,
  MinusIcon,
  ShirtIcon,
  ShoppingBagIcon,
  XIcon,
} from "lucide-react"

const categories = [
  {
    value: "clothing",
    label: "Clothing",
    children: [
      { value: "tops", label: "Tops" },
      { value: "jackets", label: "Jackets" },
    ],
  },
  {
    value: "shoes",
    label: "Shoes",
    children: [
      { value: "sneakers", label: "Sneakers" },
      { value: "boots", label: "Boots" },
    ],
  },
  {
    value: "bags",
    label: "Bags",
    children: [
      { value: "backpacks", label: "Backpacks" },
      { value: "totes", label: "Totes" },
    ],
  },
]

const products = [
  { name: "Linen Shirt", category: "tops", price: 38 },
  { name: "Striped Tee", category: "tops", price: 22 },
  { name: "Rain Jacket", category: "jackets", price: 96 },
  { name: "Canvas Sneakers", category: "sneakers", price: 64 },
  { name: "Trail Runners", category: "sneakers", price: 88 },
  { name: "Ankle Boots", category: "boots", price: 120 },
  { name: "Daypack", category: "backpacks", price: 72 },
  { name: "Market Tote", category: "totes", price: 28 },
]

const icons = {
  clothing: ShirtIcon,
  shoes: FootprintsIcon,
  bags: ShoppingBagIcon,
}

const nodes = treeDataNodes(categories)
const tree = createTreeCollection(nodes)
const labels = new Map(nodes.map((node) => [node.key, node.item.label]))

const countOf = (key: string) =>
  products.filter(
    (product) =>
      product.category === key || tree.parent(product.category) === key
  ).length

type CatalogFiltersState = { filters: string[] }

const catalogFilters = definePrimitive({
  name: "catalog-filters",
  state: (): CatalogFiltersState => ({ filters: ["tops", "shoes"] }),
  api: (context) => {
    const { store } = context
    let states = {
      filters: [] as string[],
      read: treeCheckedStates(tree, [], "trunk"),
    }
    return {
      checkedOf(state: CatalogFiltersState, key: string) {
        if (states.filters !== state.filters) {
          states = {
            filters: state.filters,
            read: treeCheckedStates(tree, state.filters, "trunk"),
          }
        }
        return states.read(key)
      },
      recovery: createFocusRecovery({
        fallback: ({ key }) =>
          context.element("box", key) ?? context.element("box"),
      }),
      toggle(key: string) {
        store.set({
          filters: toggleTreeChecked(tree, store.get().filters, key, {
            strategy: "trunk",
          }),
        })
      },
      clear: () => store.set({ filters: [] }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    results: slot<object, { filters: string[]; shown: typeof products }>({
      state: (state, { api }) => ({
        filters: state.filters,
        shown: state.filters.length
          ? products.filter(
              (product) => api.checkedOf(state, product.category) === true
            )
          : products,
      }),
    }),
    box: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => {
        const checked = api.checkedOf(state, key)
        return {
          type: "button",
          role: "checkbox",
          "aria-checked":
            checked === "indeterminate" ? "mixed" : String(checked),
        }
      },
      press: ({ api, key }) => api.toggle(key),
    }),
    chip: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.toggle(key),
      bind: (el, part) => part.api.recovery.bind(el, part),
    }),
    clear: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.clear(),
      bind: (el, part) => part.api.recovery.bind(el, part),
    }),
  }),
})

const parts = createParts(catalogFilters, {
  root: "div",
  results: "div",
  box: "button",
  chip: "button",
  clear: "button",
})

const CatalogFilters = parts.Root

const CatalogFiltersResults = parts.Results

const CatalogFiltersBox = parts.Box

const CatalogFiltersChip = parts.Chip

const CatalogFiltersClear = parts.Clear

function Example() {
  const heading = React.useId()
  const option = (key: string) => (
    <label key={key} data-slot="label">
      <CatalogFiltersBox value={key}>
        <CheckIcon aria-hidden="true" />
        <MinusIcon aria-hidden="true" />
      </CatalogFiltersBox>
      {labels.get(key)}
      <span data-slot="hint">{countOf(key)}</span>
    </label>
  )
  return (
    <CatalogFilters>
      <div
        role="group"
        aria-labelledby={heading}
        data-slot="catalog-filters-sidebar"
      >
        <h3 id={heading}>Category</h3>
        {categories.map((category) => (
          <div key={category.value} data-slot="catalog-filters-group">
            {option(category.value)}
            {category.children.map((child) => option(child.value))}
          </div>
        ))}
      </div>
      <CatalogFiltersResults>
        {({ filters, shown }) => (
          <>
            <div data-slot="catalog-filters-chips">
              <strong>
                {shown.length} {shown.length === 1 ? "product" : "products"}
              </strong>
              {filters.map((key) => (
                <CatalogFiltersChip
                  key={key}
                  value={key}
                  aria-label={`Remove ${labels.get(key)}`}
                >
                  {labels.get(key)}
                  <XIcon aria-hidden="true" />
                </CatalogFiltersChip>
              ))}
              {filters.length > 0 && (
                <CatalogFiltersClear
                  render={<Button data-variant="ghost" data-size="sm" />}
                >
                  Clear All
                </CatalogFiltersClear>
              )}
            </div>
            <ul data-slot="catalog-filters-products">
              {shown.map((product) => {
                const Icon =
                  icons[tree.parent(product.category) as keyof typeof icons]
                return (
                  <li key={product.name}>
                    <span data-slot="catalog-filters-photo">
                      <Icon aria-hidden="true" />
                    </span>
                    <span data-slot="stack">
                      {product.name}
                      <span data-slot="hint">
                        {labels.get(product.category)}
                      </span>
                    </span>
                    <span>${product.price}</span>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </CatalogFiltersResults>
    </CatalogFilters>
  )
}

export {
  CatalogFilters,
  catalogFilters,
  CatalogFiltersBox,
  CatalogFiltersChip,
  CatalogFiltersClear,
  CatalogFiltersResults,
  type CatalogFiltersState,
  Example,
}
