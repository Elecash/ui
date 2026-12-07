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
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"
import {
  BellIcon,
  BellOffIcon,
  CalendarIcon,
  CloudRainIcon,
  CloudUploadIcon,
  MessageCircleIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

const alerts: Record<
  string,
  { title: string; body: string; time: string; icon: LucideIcon }
> = {
  backup: {
    title: "Backing up photos",
    body: "128 of 340 uploaded",
    time: "Ongoing",
    icon: CloudUploadIcon,
  },
  review: {
    title: "Design review",
    body: "Starts in 10 minutes in Room 4",
    time: "2m",
    icon: CalendarIcon,
  },
  message: {
    title: "Priya",
    body: "Are we still on for lunch?",
    time: "8m",
    icon: MessageCircleIcon,
  },
  rain: {
    title: "Rain at 4 PM",
    body: "Take a jacket if you head out",
    time: "1h",
    icon: CloudRainIcon,
  },
}

const ongoing = "backup"

type AlertAction = "mute" | "clear"

type FeedState = {
  shown: string[]
  muted: string[]
  open: SwipeOpen | null
  swiping: SwipeDraft | null
  focused: string | null
}

const feed = definePrimitive({
  name: "alertfeed",
  state: (): FeedState => ({
    shown: Object.keys(alerts),
    muted: [],
    open: null,
    swiping: null,
    focused: null,
  }),
  live: ["swiping"],
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<FeedState, { value: string }>(context, {
      slot: "row",
      key: "focused",
    })
    const swipe = createSwipeActions<FeedState>(context, {
      key: "open",
      draft: "swiping",
      onFullSwipe: (key) => clear(key),
      fullSwipe: () => 0.5,
      disabled: (key) => key === ongoing,
    })
    function clear(key: string) {
      const { shown } = store.get()
      const index = shown.indexOf(key)
      const next = shown.filter((other) => other !== key)
      const focused = context.element("list")?.contains(document.activeElement)
      swipe.close()
      store.set({ shown: next })
      announce(`${alerts[key].title} cleared.`)
      if (focused) {
        queueMicrotask(() =>
          roving.focus(next[Math.min(index, next.length - 1)])
        )
      }
      return true
    }
    return {
      roving,
      swipe,
      run(key: string, action: AlertAction) {
        if (action === "clear") {
          clear(key)
          return
        }
        const { muted } = store.get()
        const on = !muted.includes(key)
        swipe.close({ focus: true })
        store.set({
          muted: on ? [...muted, key] : muted.filter((other) => other !== key),
        })
        announce(`${alerts[key].title} ${on ? "muted" : "unmuted"}.`)
      },
      restore() {
        swipe.close()
        store.set({ shown: Object.keys(alerts) })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { shown: string[]; muted: string[] }>({
      state: (state) => ({ shown: state.shown, muted: state.muted }),
    }),
    list: slot({ attrs: () => ({ role: "list" }) }),
    row: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        role: "listitem",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-describedby":
          part.key === ongoing ? undefined : `${part.id}-hint`,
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
        keydown: (event, { el, api, key }) =>
          api.swipe.keydown(event, key) ||
          (event.target === el && api.roving.keydown(event, el!)),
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
      live: live<FeedState, any, { value: string }>((state, { api, key }) =>
        api.swipe.contentAttrs(state, key)
      ),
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
    action: slot<{ id: string; row: string; action: AlertAction }>({
      props: { row: "string", action: "string" },
      attrs: (state, { props }) => ({
        type: "button",
        tabindex: "-1",
        "aria-label":
          props.action === "clear"
            ? "Clear"
            : state.muted.includes(props.row)
              ? "Unmute"
              : "Mute",
        "data-action": props.action,
      }),
      press: ({ api, props }) => api.run(props.row, props.action),
    }),
    restore: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled":
          state.shown.length === Object.keys(alerts).length
            ? "true"
            : undefined,
      }),
      press: ({ api }) => api.restore(),
    }),
    hint: slot({
      attrs: (_state, { id }) => ({ id: `${id}-hint`, hidden: "" }),
    }),
  }),
})

const parts = createParts(feed, {
  root: "div",
  list: "div",
  row: "div",
  content: "div",
  restore: "button",
  hint: "span",
})

const Feed = parts.Root

const FeedList = parts.List

const FeedRow = parts.Row

const FeedContent = parts.Content

const FeedRestore = parts.Restore

const FeedHint = parts.Hint

function FeedActions({
  row,
  side,
  ...props
}: { row: string; side: SwipeSide } & PartProps<"div">) {
  return usePart(
    feed,
    "actions",
    { id: `${row}-${side}`, row, side },
    props,
    "div"
  )
}

function FeedAction({
  row,
  action,
  ...props
}: { row: string; action: AlertAction } & PartProps<"button">) {
  return usePart(
    feed,
    "action",
    { id: `${row}-${action}`, row, action },
    props,
    "button"
  )
}

function Example() {
  return (
    <Feed>
      {({ shown, muted }) => (
        <>
          <div data-slot="controls">
            <FeedRestore render={<Button data-size="sm" />}>
              Restore All
            </FeedRestore>
          </div>
          <FeedList aria-label="Notifications">
            {shown.map((key) => {
              const { title, body, time, icon: Icon } = alerts[key]
              return (
                <FeedRow key={key} value={key}>
                  <FeedContent value={key}>
                    <span data-slot="media">
                      <Icon aria-hidden="true" />
                    </span>
                    <div data-slot="alertfeed-text">
                      <strong>{title}</strong>
                      <span data-slot="hint">{body}</span>
                    </div>
                    <span data-slot="hint">
                      {muted.includes(key) && (
                        <BellOffIcon role="img" aria-label="Muted" />
                      )}
                      {time}
                    </span>
                  </FeedContent>
                  <FeedActions row={key} side="end">
                    <FeedAction row={key} action="mute">
                      {muted.includes(key) ? (
                        <BellIcon aria-hidden="true" />
                      ) : (
                        <BellOffIcon aria-hidden="true" />
                      )}
                    </FeedAction>
                    <FeedAction row={key} action="clear">
                      <XIcon aria-hidden="true" />
                    </FeedAction>
                  </FeedActions>
                </FeedRow>
              )
            })}
          </FeedList>
          <FeedHint>Press Left for actions.</FeedHint>
        </>
      )}
    </Feed>
  )
}

export { Example }
