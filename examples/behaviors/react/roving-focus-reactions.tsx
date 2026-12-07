import * as React from "react"
import { createRovingFocus, definePrimitive, selects } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { SmilePlusIcon } from "lucide-react"

const emoji: Record<string, { symbol: string; name: string }> = {
  thumbs: { symbol: "👍", name: "Thumbs Up" },
  heart: { symbol: "❤️", name: "Heart" },
  laugh: { symbol: "😄", name: "Laugh" },
  party: { symbol: "🎉", name: "Party" },
  eyes: { symbol: "👀", name: "Eyes" },
  rocket: { symbol: "🚀", name: "Rocket" },
}

type ReactionState = {
  focused: string | null
  counts: Record<string, number>
  mine: string[]
  adding: boolean
}

const unused = (state: ReactionState) =>
  Object.keys(emoji).filter((key) => !(key in state.counts))

const reactionBar = definePrimitive({
  name: "reaction-bar",
  state: (): ReactionState => ({
    focused: null,
    counts: { party: 4, heart: 2 },
    mine: ["heart"],
    adding: false,
  }),
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<ReactionState, { value: string }>(
      context,
      {
        slot: "reaction",
        key: "focused",
        orientation: () => "horizontal",
        loop: () => true,
      }
    )
    const close = () => {
      roving.focus("add")
      store.set({ adding: false })
    }
    return {
      roving,
      close,
      toggle(key: string) {
        const { counts, mine } = store.get()
        const { [key]: count, ...others } = counts
        if (!mine.includes(key)) {
          store.set({
            counts: { ...counts, [key]: count + 1 },
            mine: [...mine, key],
          })
          return
        }
        if (count === 1) {
          const items = roving.items()
          const index = items.findIndex((item) => item.key === key)
          roving.focus((items[index + 1] ?? items[index - 1]).key)
        }
        store.set({
          counts: count === 1 ? others : { ...counts, [key]: count - 1 },
          mine: mine.filter((other) => other !== key),
        })
      },
      add(key: string) {
        const { counts, mine } = store.get()
        store.set({
          counts: { ...counts, [key]: 1 },
          mine: [...mine, key],
          adding: false,
        })
        roving.focus(key)
      },
      open() {
        store.set({ adding: true })
        roving.focus(unused(store.get())[0])
      },
      keydown(event: KeyboardEvent, el: HTMLElement) {
        if (event.key === "Escape" && store.get().adding) {
          event.preventDefault()
          close()
        } else {
          roving.keydown(event, el)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { shown: string[]; unused: string[]; adding: boolean }>({
      state: (state) => ({
        shown: Object.keys(state.counts),
        unused: unused(state),
        adding: state.adding,
      }),
      attrs: () => ({ role: "toolbar" }),
      on: {
        focusout: (event, { el, store }) => {
          if (!el!.contains(event.relatedTarget as Node | null)) {
            store.set({ adding: false })
          }
        },
      },
    }),
    reaction: slot<{ value: string }, { count: number }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      state: (state, part) => ({ count: state.counts[part.key] }),
      attrs: (state, part) => {
        const count = state.counts[part.key]
        return {
          type: "button",
          tabindex: part.api.roving.tabIndex(state, part),
          "aria-pressed": String(state.mine.includes(part.key)),
          "aria-label": `${emoji[part.key].name}, ${count} ${count === 1 ? "reaction" : "reactions"}`,
        }
      },
      press: ({ api, key }) => api.toggle(key),
      on: { keydown: (event, { el, api }) => api.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    add: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        type: "button",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-expanded": String(state.adding),
      }),
      press: ({ api, store }) =>
        store.get().adding ? api.close() : api.open(),
      on: { keydown: (event, { el, api }) => api.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    choices: slot({ attrs: () => ({ role: "group" }) }),
    choice: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        type: "button",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-label": emoji[part.key].name,
      }),
      press: ({ api, key }) => api.add(key),
      on: { keydown: (event, { el, api }) => api.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(reactionBar, {
  root: "div",
  reaction: "button",
  add: "button",
  choices: "div",
  choice: "button",
})

const ReactionBar = parts.Root

const ReactionBarReaction = parts.Reaction

const ReactionBarAdd = parts.Add

const ReactionBarChoices = parts.Choices

const ReactionBarChoice = parts.Choice

function Example() {
  return (
    <div data-slot="reaction-bar-message">
      <span data-slot="initials" aria-hidden="true">
        PR
      </span>
      <div data-slot="reaction-bar-body">
        <p>
          <strong>Priya</strong> <span data-slot="hint">10:24</span>
        </p>
        <p>
          The new onboarding went live this morning. Thank you all for the late
          reviews and the last minute fixes!
        </p>
        <ReactionBar aria-label="Reactions">
          {({ shown, unused, adding }) => (
            <>
              {shown.map((key) => (
                <ReactionBarReaction key={key} value={key}>
                  {({ count }) => (
                    <>
                      <span aria-hidden="true">{emoji[key].symbol}</span>
                      {count}
                    </>
                  )}
                </ReactionBarReaction>
              ))}
              {unused.length > 0 && (
                <ReactionBarAdd value="add" aria-label="Add Reaction">
                  <SmilePlusIcon aria-hidden="true" />
                </ReactionBarAdd>
              )}
              {adding && (
                <ReactionBarChoices aria-label="Pick a reaction">
                  {unused.map((key) => (
                    <ReactionBarChoice key={key} value={key}>
                      <span aria-hidden="true">{emoji[key].symbol}</span>
                    </ReactionBarChoice>
                  ))}
                </ReactionBarChoices>
              )}
            </>
          )}
        </ReactionBar>
      </div>
    </div>
  )
}

export { Example }
