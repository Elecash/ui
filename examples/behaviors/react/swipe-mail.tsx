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
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const mail: Record<
  string,
  { from: string; subject: string; preview: string; time: string }
> = {
  photos: {
    from: "Maya",
    subject: "Trip photos",
    preview: "The ones from the lake turned out great.",
    time: "9:41",
  },
  lunch: {
    from: "Ben",
    subject: "Friday lunch",
    preview: "The noodle place opens at noon. I can book a table.",
    time: "9:12",
  },
  viewing: {
    from: "Olga",
    subject: "Apartment viewing",
    preview: "Saturday at ten works for the landlord.",
    time: "Yesterday",
  },
  club: {
    from: "Book Club",
    subject: "Next month's pick",
    preview: "Three titles made the list. Voting ends on Sunday.",
    time: "Yesterday",
  },
  recital: {
    from: "Sam",
    subject: "Recital tickets",
    preview: "I saved two seats near the front for you.",
    time: "Monday",
  },
}

type MailAction = "archive" | "delete"

type MailroomState = {
  messages: string[]
  removed: { key: string; index: number; action: MailAction }[]
  open: SwipeOpen | null
  swiping: SwipeDraft | null
  focused: string | null
}

const done = { archive: "archived", delete: "deleted" }

const mailroom = definePrimitive({
  name: "mailroom",
  state: (): MailroomState => ({
    messages: Object.keys(mail),
    removed: [],
    open: null,
    swiping: null,
    focused: null,
  }),
  live: ["swiping"],
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<MailroomState, { value: string }>(
      context,
      { slot: "row", key: "focused" }
    )
    const swipe = createSwipeActions<MailroomState>(context, {
      key: "open",
      draft: "swiping",
      onFullSwipe: (key, side) =>
        remove(key, side === "start" ? "archive" : "delete"),
    })
    function remove(key: string, action: MailAction) {
      const { messages, removed } = store.get()
      const index = messages.indexOf(key)
      const next = messages.filter((other) => other !== key)
      const focused = context.element("list")?.contains(document.activeElement)
      swipe.close()
      store.set({
        messages: next,
        removed: [...removed, { key, index, action }],
      })
      announce(`${mail[key].subject} ${done[action]}.`)
      if (focused) {
        queueMicrotask(() =>
          next.length
            ? roving.focus(next[Math.min(index, next.length - 1)])
            : context.element("undo")?.focus()
        )
      }
      return true
    }
    return {
      roving,
      swipe,
      remove,
      undo() {
        const { messages, removed } = store.get()
        const last = removed.at(-1)
        if (!last) {
          return
        }
        store.set({
          messages: [
            ...messages.slice(0, last.index),
            last.key,
            ...messages.slice(last.index),
          ],
          removed: removed.slice(0, -1),
        })
        announce(`${mail[last.key].subject} restored.`)
        roving.focus(last.key)
      },
    }
  },
  slots: (slot) => ({
    root: slot<
      object,
      { messages: string[]; last?: { key: string; action: MailAction } }
    >({
      state: (state) => ({
        messages: state.messages,
        last: state.removed.at(-1),
      }),
    }),
    list: slot({ attrs: () => ({ role: "list" }) }),
    row: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        role: "listitem",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-describedby": `${part.id}-hint`,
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
      live: live<MailroomState, any, { value: string }>((state, { api, key }) =>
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
    action: slot<{ id: string; row: string; action: MailAction }>({
      props: { row: "string", action: "string" },
      attrs: () => ({ type: "button", tabindex: "-1" }),
      press: ({ api, props }) => api.remove(props.row, props.action),
    }),
    undo: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.undo(),
    }),
    hint: slot({
      attrs: (_state, { id }) => ({ id: `${id}-hint`, hidden: "" }),
    }),
  }),
})

const parts = createParts(mailroom, {
  root: "div",
  list: "div",
  row: "div",
  content: "div",
  undo: "button",
  hint: "span",
})

const Mailroom = parts.Root

const MailroomList = parts.List

const MailroomRow = parts.Row

const MailroomContent = parts.Content

const MailroomUndo = parts.Undo

const MailroomHint = parts.Hint

function MailroomActions({
  row,
  side,
  ...props
}: { row: string; side: SwipeSide } & PartProps<"div">) {
  return usePart(
    mailroom,
    "actions",
    { id: `${row}-${side}`, row, side },
    props,
    "div"
  )
}

function MailroomAction({
  row,
  action,
  ...props
}: { row: string; action: MailAction } & PartProps<"button">) {
  return usePart(
    mailroom,
    "action",
    { id: `${row}-${action}`, row, action },
    props,
    "button"
  )
}

function Example() {
  return (
    <Mailroom>
      {({ messages, last }) => (
        <>
          <MailroomList aria-label="Inbox">
            {messages.map((key) => (
              <MailroomRow key={key} value={key}>
                <MailroomContent value={key}>
                  <span data-slot="initials" aria-hidden="true">
                    {mail[key].from[0]}
                  </span>
                  <div data-slot="mailroom-text">
                    <div data-slot="mailroom-from">
                      <strong>{mail[key].from}</strong>
                      <span data-slot="hint">{mail[key].time}</span>
                    </div>
                    <div data-slot="mailroom-subject">
                      <span>{mail[key].subject}</span>
                      <span data-slot="hint">{mail[key].preview}</span>
                    </div>
                  </div>
                </MailroomContent>
                <MailroomActions row={key} side="start">
                  <MailroomAction row={key} action="archive">
                    Archive
                  </MailroomAction>
                </MailroomActions>
                <MailroomActions row={key} side="end">
                  <MailroomAction row={key} action="delete">
                    Delete
                  </MailroomAction>
                </MailroomActions>
              </MailroomRow>
            ))}
          </MailroomList>
          {messages.length === 0 && <p data-slot="hint">No new mail</p>}
          {last && (
            <div data-slot="mailroom-notice">
              <span>
                {mail[last.key].subject} {done[last.action]}
              </span>
              <MailroomUndo>Undo</MailroomUndo>
            </div>
          )}
          <MailroomHint>Press Left or Right for actions.</MailroomHint>
        </>
      )}
    </Mailroom>
  )
}

export { Example }
