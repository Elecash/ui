import * as React from "react"
import { definePrimitive, position } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import {
  textFieldAdapter,
  type TextEditorAdapter,
} from "@ui-sdk/core/trigger-menu"

const people = [
  { id: "maya", name: "Maya", team: "Design" },
  { id: "leo", name: "Leo", team: "Engineering" },
  { id: "priya", name: "Priya", team: "Marketing" },
  { id: "sam", name: "Sam", team: "Support" },
  { id: "nora", name: "Nora", team: "Sales" },
  { id: "omar", name: "Omar", team: "Finance" },
]

type Person = (typeof people)[number]

type MentionsState = {
  query: string | null
  at: number
  highlighted: string | null
  dismissed: number | null
}

const matching = (query: string) =>
  people
    .filter((person) =>
      [person.name, person.team].some((text) =>
        text.toLowerCase().startsWith(query.toLowerCase())
      )
    )
    .slice(0, 5)

const isOpen = (state: MentionsState) =>
  state.query !== null && matching(state.query).length > 0

const mentions = definePrimitive({
  name: "mentions",
  state: (): MentionsState => ({
    query: null,
    at: 0,
    highlighted: null,
    dismissed: null,
  }),
  api: (context) => {
    const { store } = context
    let editor: TextEditorAdapter | undefined
    const api = {
      mention: {
        getBoundingClientRect: () =>
          editor?.rectAt(store.get().at) ??
          context.element("field")!.getBoundingClientRect(),
      },
      connect(field: HTMLTextAreaElement) {
        editor = textFieldAdapter(field)
        return editor.subscribe(() => api.read())
      },
      read() {
        const before = editor?.textBefore(40)
        const typed = before && /(?:^|\s)@(\w*)$/.exec(before.text)
        if (!before || !typed) {
          store.set({ query: null, dismissed: null })
          return
        }
        const at = before.offset + before.text.length - typed[1].length - 1
        if (at === store.get().dismissed) {
          return
        }
        store.set({
          query: typed[1],
          at,
          highlighted: matching(typed[1])[0]?.id ?? null,
        })
      },
      highlight(id: string) {
        store.set({ highlighted: id })
      },
      step(by: number) {
        const { query, highlighted } = store.get()
        const found = matching(query ?? "")
        const index = found.findIndex((person) => person.id === highlighted)
        const next = (index + by + found.length) % found.length
        store.set({ highlighted: found[next].id })
      },
      pick(id: string) {
        const caret = editor?.selection()
        if (!editor || !caret) {
          return
        }
        const person = people.find((other) => other.id === id)!
        editor.replace(
          { start: store.get().at, end: caret.end },
          `@${person.name} `
        )
        store.set({ query: null })
      },
      close() {
        store.set({ query: null })
      },
      keydown(event: KeyboardEvent) {
        const state = store.get()
        if (!isOpen(state)) {
          return
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault()
          api.step(event.key === "ArrowDown" ? 1 : -1)
        } else if (
          (event.key === "Enter" || event.key === "Tab") &&
          !event.shiftKey &&
          state.highlighted
        ) {
          event.preventDefault()
          api.pick(state.highlighted)
        } else if (event.key === "Escape") {
          event.preventDefault()
          store.set({ query: null, dismissed: state.at })
        }
      },
    }
    return api
  },
  slots: (slot) => ({
    root: slot({}),
    field: slot({
      attrs: (state, { id }) => ({
        "aria-autocomplete": "list",
        "aria-controls": isOpen(state) ? `${id}-people` : undefined,
        "aria-activedescendant":
          isOpen(state) && state.highlighted
            ? `${id}-${state.highlighted}`
            : undefined,
      }),
      on: {
        keydown: (event, { api }) => api.keydown(event),
        blur: (_event, { api }) => api.close(),
      },
      bind: (el, { api }) => api.connect(el as HTMLTextAreaElement),
    }),
    list: slot<object, { found: Person[] }>({
      present: isOpen,
      state: (state) => ({ found: matching(state.query ?? "") }),
      attrs: (_state, { id }) => ({ id: `${id}-people`, role: "listbox" }),
      bind: (el, { api }) =>
        position(api.mention, el, {
          side: "bottom",
          align: "start",
          sideOffset: 6,
        }),
    }),
    person: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        id: `${id}-${key}`,
        role: "option",
        "aria-selected": String(state.highlighted === key),
      }),
      on: {
        mousedown: (event) => event.preventDefault(),
        pointermove: (_event, { api, key }) => api.highlight(key),
        click: (_event, { api, key }) => api.pick(key),
      },
    }),
  }),
})

const parts = createParts(mentions, {
  root: "div",
  field: "textarea",
  list: "div",
  person: "div",
})

const Mentions = parts.Root

const MentionsField = parts.Field

const MentionsList = parts.List

const MentionsPerson = parts.Person

const named = new RegExp(
  `(@(?:${people.map((person) => person.name).join("|")})\\b)`
)

function Example() {
  const [comments, setComments] = React.useState([
    {
      author: "Leo",
      text: "The launch checklist is ready. Can someone from design look over the screenshots?",
    },
  ])
  return (
    <Mentions>
      <ul data-slot="mentions-thread" aria-label="Comments">
        {comments.map((comment, index) => (
          <li key={index}>
            <span data-slot="initials" aria-hidden="true">
              {comment.author[0]}
            </span>
            <div>
              <strong>{comment.author}</strong>
              <p>
                {comment.text
                  .split(named)
                  .map((piece, at) =>
                    at % 2 ? <mark key={at}>{piece}</mark> : piece
                  )}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const text = String(new FormData(form).get("comment")).trim()
          if (text) {
            setComments([...comments, { author: "You", text }])
            form.reset()
          }
        }}
      >
        <MentionsField
          name="comment"
          rows={2}
          aria-label="Reply"
          placeholder="Reply, or type @ to mention someone"
        />
        <Button type="submit" data-size="sm">
          Reply
        </Button>
      </form>
      <MentionsList aria-label="People">
        {({ found }) =>
          found.map((person) => (
            <MentionsPerson key={person.id} value={person.id}>
              <span data-slot="initials" aria-hidden="true">
                {person.name[0]}
              </span>
              {person.name}
              <span data-slot="hint">{person.team}</span>
            </MentionsPerson>
          ))
        }
      </MentionsList>
    </Mentions>
  )
}

export { Example }
