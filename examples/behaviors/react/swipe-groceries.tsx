import * as React from "react"
import {
  announce,
  createRovingFocus,
  createSwipeActions,
  css,
  definePrimitive,
  live,
  selects,
  type SwipeDraft,
  type SwipeOpen,
  type SwipeSide,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

type Grocery = { id: string; name: string; amount: string; bought: boolean }

const groceries: Grocery[] = [
  { id: "milk", name: "Oat milk", amount: "2 cartons", bought: true },
  { id: "eggs", name: "Eggs", amount: "1 dozen", bought: false },
  { id: "bread", name: "Sourdough bread", amount: "1 loaf", bought: false },
  { id: "tomatoes", name: "Tomatoes", amount: "6", bought: false },
  { id: "coffee", name: "Coffee beans", amount: "250 g", bought: false },
]

type GroceryAction = "toggle" | "remove"

type ShoppingState = {
  items: Grocery[]
  open: SwipeOpen | null
  swiping: SwipeDraft | null
  focused: string | null
}

const shopping = definePrimitive({
  name: "shopping",
  state: (): ShoppingState => ({
    items: groceries,
    open: null,
    swiping: null,
    focused: null,
  }),
  live: ["swiping"],
  api: (context) => {
    const { store } = context
    let added = 0
    const roving = createRovingFocus<ShoppingState, { value: string }>(
      context,
      { slot: "row", key: "focused" }
    )
    const swipe = createSwipeActions<ShoppingState>(context, {
      key: "open",
      draft: "swiping",
      onFullSwipe: (key, side) => side === "start" && toggle(key),
    })
    const inList = () =>
      !!context.element("list")?.contains(document.activeElement)
    function toggle(key: string) {
      const { items } = store.get()
      const item = items.find((other) => other.id === key)!
      swipe.close({ focus: inList() })
      store.set({
        items: items.map((other) =>
          other === item ? { ...item, bought: !item.bought } : other
        ),
      })
      announce(`${item.name} ${item.bought ? "back on the list" : "bought"}.`)
      return true
    }
    return {
      roving,
      swipe,
      toggle,
      remove(key: string) {
        const { items } = store.get()
        const index = items.findIndex((item) => item.id === key)
        const next = items.filter((item) => item.id !== key)
        const focused = inList()
        swipe.close()
        store.set({ items: next })
        announce(`${items[index].name} removed.`)
        if (focused) {
          queueMicrotask(() =>
            next.length
              ? roving.focus(next[Math.min(index, next.length - 1)].id)
              : context.element("input")?.focus()
          )
        }
      },
      add(event: SubmitEvent, form: HTMLFormElement) {
        event.preventDefault()
        const name = new FormData(form).get("item")?.toString().trim()
        form.reset()
        if (!name) {
          return
        }
        const item = { id: `added-${++added}`, name, amount: "", bought: false }
        store.set({ items: [...store.get().items, item] })
        announce(`${name} added.`)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { items: Grocery[] }>({
      state: (state) => ({ items: state.items }),
    }),
    form: slot({
      on: {
        submit: (event, { el, api }) => api.add(event, el as HTMLFormElement),
      },
    }),
    input: slot({ attrs: () => ({ name: "item", autocomplete: "off" }) }),
    list: slot({ attrs: () => ({ role: "list" }) }),
    row: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        role: "listitem",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-describedby": `${part.id}-hint`,
        "data-bought": state.items.find((item) => item.id === part.key)?.bought
          ? ""
          : undefined,
        "data-open": state.open?.key === part.key ? state.open.side : undefined,
        style: css({
          position: "relative",
          overflow: "hidden",
          "touch-action": "pan-y",
        }),
      }),
      on: {
        pointerdown: (event, { el, api, key }) =>
          api.swipe.pointerdown(event, key, el!),
        keydown: (event, { el, api, key }) => {
          if (api.swipe.keydown(event, key) || event.target !== el) {
            return
          }
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault()
            api.toggle(key)
          } else {
            api.roving.keydown(event, el!)
          }
        },
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.swipe.bindRow(el, part.key),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
    content: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({
        style: css({
          position: "relative",
          "z-index": "1",
          transform: "translateX(var(--swipe-x, 0px))",
        }),
      }),
      live: live<ShoppingState, any, { value: string }>((state, { api, key }) =>
        api.swipe.contentAttrs(state, key)
      ),
    }),
    check: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        tabindex: "-1",
        "aria-label": "Bought",
        "aria-pressed": state.items.find((item) => item.id === key)?.bought
          ? "true"
          : "false",
      }),
      press: ({ api, key }) => api.toggle(key),
    }),
    actions: slot<{ id: string; row: string; side: SwipeSide }>({
      props: { row: "string", side: "string" },
      attrs: (state, { props, api }) => ({
        ...api.swipe.actionsAttrs(state, props.row, props.side),
        style: css({
          position: "absolute",
          top: "0",
          bottom: "0",
          [props.side === "start" ? "inset-inline-start" : "inset-inline-end"]:
            "0",
          display: "flex",
        }),
      }),
      bind: (el, { props, api }) =>
        api.swipe.bindActions(el, props.row, props.side),
    }),
    action: slot<{ id: string; row: string; action: GroceryAction }>({
      props: { row: "string", action: "string" },
      attrs: () => ({ type: "button", tabindex: "-1" }),
      press: ({ api, props }) =>
        props.action === "toggle"
          ? api.toggle(props.row)
          : api.remove(props.row),
    }),
    hint: slot({
      attrs: (_state, { id }) => ({ id: `${id}-hint`, hidden: "" }),
    }),
  }),
})

const parts = createParts(shopping, {
  root: "div",
  form: "form",
  input: "input",
  list: "div",
  row: "div",
  content: "div",
  check: "button",
  hint: "span",
})

const Shopping = parts.Root

const ShoppingForm = parts.Form

const ShoppingInput = parts.Input

const ShoppingList = parts.List

const ShoppingRow = parts.Row

const ShoppingContent = parts.Content

const ShoppingCheck = parts.Check

const ShoppingHint = parts.Hint

function ShoppingActions({
  row,
  side,
  ...props
}: { row: string; side: SwipeSide } & PartProps<"div">) {
  return usePart(
    shopping,
    "actions",
    { id: `${row}-${side}`, row, side },
    props,
    "div"
  )
}

function ShoppingAction({
  row,
  action,
  ...props
}: { row: string; action: GroceryAction } & PartProps<"button">) {
  return usePart(
    shopping,
    "action",
    { id: `${row}-${action}`, row, action },
    props,
    "button"
  )
}

function Example() {
  return (
    <Shopping>
      {({ items }) => (
        <>
          <div data-slot="shopping-head">
            <h3>Groceries</h3>
            {items.length > 0 && (
              <span data-slot="hint">
                {items.filter((item) => item.bought).length} of {items.length}{" "}
                bought
              </span>
            )}
          </div>
          <ShoppingForm>
            <ShoppingInput
              render={<Input />}
              aria-label="Add an item"
              placeholder="Add an item"
            />
            <Button type="submit">Add</Button>
          </ShoppingForm>
          <ShoppingList aria-label="Groceries">
            {items.map(({ id, name, amount, bought }) => (
              <ShoppingRow key={id} value={id}>
                <ShoppingContent value={id}>
                  <ShoppingCheck value={id}>
                    <CheckIcon aria-hidden="true" />
                  </ShoppingCheck>
                  <span data-slot="shopping-name">{name}</span>
                  <span data-slot="hint">{amount}</span>
                </ShoppingContent>
                <ShoppingActions row={id} side="start">
                  <ShoppingAction row={id} action="toggle">
                    {bought ? "Put Back" : "Bought"}
                  </ShoppingAction>
                </ShoppingActions>
                <ShoppingActions row={id} side="end">
                  <ShoppingAction row={id} action="remove">
                    Remove
                  </ShoppingAction>
                </ShoppingActions>
              </ShoppingRow>
            ))}
          </ShoppingList>
          {items.length === 0 && <p data-slot="hint">Nothing left to buy.</p>}
          <ShoppingHint>
            Press Space to mark as bought, or Left or Right for actions.
          </ShoppingHint>
        </>
      )}
    </Shopping>
  )
}

export { Example }
