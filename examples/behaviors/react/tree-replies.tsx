import * as React from "react"
import { createTreeCollection, css, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const comments = [
  {
    key: "sunflowers",
    parent: null,
    author: "Maya",
    color: "#f5c542",
    time: "3 hours ago",
    text: "Could we plant a row of sunflowers along the fence this spring? The bees would love them.",
  },
  {
    key: "shade",
    parent: "sunflowers",
    author: "Leo",
    color: "#7cc4f8",
    time: "2 hours ago",
    text: "Yes! They'd give the tomatoes some shade in the afternoon too.",
  },
  {
    key: "seeds",
    parent: "shade",
    author: "Maya",
    color: "#f5c542",
    time: "2 hours ago",
    text: "Good point. I saved seeds from last year, so I can bring them.",
  },
  {
    key: "school",
    parent: "seeds",
    author: "Ana",
    color: "#8fd694",
    time: "1 hour ago",
    text: "Could you save me a few? I'd like some for the school bed.",
  },
  {
    key: "plenty",
    parent: "school",
    author: "Maya",
    color: "#f5c542",
    time: "45 minutes ago",
    text: "Of course, there are plenty.",
  },
  {
    key: "north",
    parent: "sunflowers",
    author: "Sam",
    color: "#f59bb5",
    time: "1 hour ago",
    text: "They get tall. Maybe at the north end, so they don't block the other beds?",
  },
  {
    key: "herbs",
    parent: null,
    author: "Ivy",
    color: "#c3a6f0",
    time: "40 minutes ago",
    text: "Can we bring the herb spiral back? The basil did so well there.",
  },
  {
    key: "saturday",
    parent: "herbs",
    author: "Tom",
    color: "#f7a76c",
    time: "10 minutes ago",
    text: "I'll rebuild it on Saturday morning if anyone wants to help.",
  },
]

const byKey = Object.fromEntries(
  comments.map((comment) => [comment.key, comment])
)

const deepest = 3

type RepliesState = { collapsed: string[] }

const replies = definePrimitive({
  name: "replies",
  state: (): RepliesState => ({ collapsed: ["seeds"] }),
  api: (context) => {
    const { store } = context
    const thread = createTreeCollection(comments)
    return {
      thread,
      toggle(key: string) {
        const { collapsed } = store.get()
        store.set({
          collapsed: collapsed.includes(key)
            ? collapsed.filter((other) => other !== key)
            : [...collapsed, key],
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { top: readonly string[] }>({
      state: (_state, { api }) => ({ top: api.thread.children(null) }),
    }),
    comment: slot<
      { value: string },
      { replies: readonly string[]; flat: boolean; to: string | null }
    >({
      props: { value: "string" },
      state: (_state, { api, key }) => {
        const parent = api.thread.parent(key)
        return {
          replies: api.thread.children(key),
          flat: api.thread.level(key) >= deepest,
          to:
            parent && api.thread.level(key) > deepest
              ? byKey[parent].author
              : null,
        }
      },
      attrs: (_state, { key }) => ({
        "aria-label": `${byKey[key].author}, ${byKey[key].time}`,
        style: css({ "--avatar": byKey[key].color }),
      }),
    }),
    line: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ "aria-hidden": "true" }),
      on: {
        click: (_event, { api, key }) => api.toggle(key),
      },
    }),
    toggle: slot<{ value: string }, { hidden: number; open: boolean }>({
      props: { value: "string" },
      state: (state, { api, key }) => ({
        hidden: api.thread.descendants(key).length,
        open: !state.collapsed.includes(key),
      }),
      attrs: (state, { id, key }) => ({
        type: "button",
        "aria-expanded": String(!state.collapsed.includes(key)),
        "aria-controls": `${id}-${key}`,
      }),
      press: ({ api, key }) => api.toggle(key),
    }),
    group: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, id, key }) => ({
        id: `${id}-${key}`,
        role: "group",
        "aria-label": `Replies to ${byKey[key].author}`,
        hidden: state.collapsed.includes(key) ? "" : undefined,
        "data-flat": api.thread.level(key) >= deepest ? "" : undefined,
      }),
    }),
  }),
})

const parts = createParts(replies, {
  root: "section",
  comment: "article",
  line: "div",
  toggle: "button",
  group: "div",
})

const Replies = parts.Root

const RepliesComment = parts.Comment

const RepliesLine = parts.Line

const RepliesToggle = parts.Toggle

const RepliesGroup = parts.Group

function Comment({ value }: { value: string }) {
  const comment = byKey[value]
  return (
    <RepliesComment value={value}>
      {({ replies, flat, to }) => (
        <>
          <span data-slot="replies-avatar" aria-hidden="true">
            {comment.author[0]}
          </span>
          <div data-slot="replies-body">
            <p>
              <strong>{comment.author}</strong>
              <span data-slot="hint">
                {to ? `to ${to}, ` : ""}
                {comment.time}
              </span>
            </p>
            <p>{comment.text}</p>
            {replies.length > 0 && (
              <>
                <RepliesToggle value={value}>
                  {({ hidden, open }) =>
                    open
                      ? "Hide Replies"
                      : `Show ${hidden} ${hidden === 1 ? "Reply" : "Replies"}`
                  }
                </RepliesToggle>
                <RepliesGroup value={value}>
                  {replies.map((reply) => (
                    <Comment key={reply} value={reply} />
                  ))}
                </RepliesGroup>
              </>
            )}
          </div>
          {replies.length > 0 && !flat && <RepliesLine value={value} />}
        </>
      )}
    </RepliesComment>
  )
}

function Example() {
  return (
    <Replies aria-label="Comments">
      {({ top }) => top.map((key) => <Comment key={key} value={key} />)}
    </Replies>
  )
}

export { Example }
