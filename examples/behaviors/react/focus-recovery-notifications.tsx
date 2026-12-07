import * as React from "react"
import { announce, createFocusRecovery, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  CalendarDays,
  CircleCheck,
  HardDrive,
  MessageSquare,
  Package,
  X,
  type LucideIcon,
} from "lucide-react"

const updates: Record<
  string,
  { icon: LucideIcon; title: string; detail: string }
> = {
  review: {
    icon: MessageSquare,
    title: "Maya asked for a review",
    detail: "Homepage copy · 2m",
  },
  build: {
    icon: CircleCheck,
    title: "Build finished",
    detail: "All checks passed · 14m",
  },
  lunch: {
    icon: CalendarDays,
    title: "Team lunch on Friday",
    detail: "From Noor · 1h",
  },
  storage: {
    icon: HardDrive,
    title: "Storage is almost full",
    detail: "2 GB left · Yesterday",
  },
  parcel: {
    icon: Package,
    title: "Package delivered",
    detail: "At the front desk · Mon",
  },
}

type NotificationsState = { items: string[] }

type ItemProps = { value: string; index: number }

const notifications = definePrimitive({
  name: "notifications",
  state: (): NotificationsState => ({ items: Object.keys(updates) }),
  api: (context) => {
    const { store } = context
    return {
      recovery: createFocusRecovery<ItemProps>({
        fallback: (lost) => {
          const { items } = store.get()
          const next = items[lost.props.index] ?? items.at(-1)
          return next
            ? context.element("dismiss", next)
            : context.element("empty")
        },
      }),
      dismiss(id: string) {
        const { items } = store.get()
        store.set({ items: items.filter((other) => other !== id) })
        announce(`${updates[id].title} dismissed.`)
      },
      clear() {
        if (store.get().items.length) {
          store.set({ items: [] })
          announce("All notifications cleared.")
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, NotificationsState>({
      state: (state) => ({ items: state.items }),
      attrs: () => ({ role: "group" }),
    }),
    clear: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.items.length ? undefined : "true",
      }),
      press: ({ api }) => api.clear(),
    }),
    list: slot({}),
    item: slot<ItemProps>({
      props: { value: "string", index: "number" },
      bind: (el, part) => part.api.recovery.bind(el, part),
    }),
    dismiss: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.dismiss(key),
    }),
    empty: slot({
      present: (state) => !state.items.length,
      attrs: () => ({ tabindex: "-1" }),
    }),
  }),
})

const parts = createParts(notifications, {
  root: "div",
  clear: "button",
  list: "ul",
  item: "li",
  dismiss: "button",
  empty: "p",
})

const Notifications = parts.Root

const NotificationsClear = parts.Clear

const NotificationsList = parts.List

const NotificationsItem = parts.Item

const NotificationsDismiss = parts.Dismiss

const NotificationsEmpty = parts.Empty

function Example() {
  return (
    <Notifications aria-label="Notifications">
      {({ items }) => (
        <>
          <div data-slot="row">
            <h3>Notifications</h3>
            {items.length > 0 && <span data-slot="badge">{items.length}</span>}
            <NotificationsClear>Clear All</NotificationsClear>
          </div>
          <NotificationsList>
            {items.map((id, index) => {
              const { icon: Icon, title, detail } = updates[id]
              return (
                <NotificationsItem key={id} value={id} index={index}>
                  <span data-slot="media">
                    <Icon aria-hidden="true" />
                  </span>
                  <span data-slot="label">{title}</span>
                  <span data-slot="hint">{detail}</span>
                  <NotificationsDismiss
                    value={id}
                    aria-label={`Dismiss ${title}`}
                  >
                    <X aria-hidden="true" />
                  </NotificationsDismiss>
                </NotificationsItem>
              )
            })}
          </NotificationsList>
          <NotificationsEmpty>You're all caught up.</NotificationsEmpty>
        </>
      )}
    </Notifications>
  )
}

export { Example }
