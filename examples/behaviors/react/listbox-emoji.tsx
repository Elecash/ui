import * as React from "react"
import {
  createChange,
  createListbox,
  definePrimitive,
  selects,
  type ChangeDetails,
  type ListItem,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const emoji: ListItem[] = [
  { value: "👍", label: "Thumbs Up", keywords: ["yes", "agree", "like"] },
  { value: "❤️", label: "Red Heart", keywords: ["love", "like"] },
  { value: "😍", label: "Heart Eyes", keywords: ["love", "wow"] },
  { value: "😂", label: "Tears of Joy", keywords: ["laugh", "funny"] },
  { value: "🎉", label: "Party Popper", keywords: ["celebrate", "hooray"] },
  { value: "🥳", label: "Partying Face", keywords: ["celebrate", "birthday"] },
  { value: "🎂", label: "Birthday Cake", keywords: ["party", "dessert"] },
  { value: "🍰", label: "Shortcake", keywords: ["cake", "dessert", "party"] },
  { value: "🧁", label: "Cupcake", keywords: ["cake", "dessert"] },
  { value: "🎈", label: "Balloon", keywords: ["party", "birthday"] },
  { value: "🙌", label: "Raised Hands", keywords: ["hooray", "thanks"] },
  { value: "👏", label: "Clapping Hands", keywords: ["bravo", "applause"] },
  { value: "🙏", label: "Folded Hands", keywords: ["thanks", "please"] },
  { value: "👀", label: "Eyes", keywords: ["look", "watching"] },
  { value: "🔥", label: "Fire", keywords: ["hot", "great"] },
  { value: "✨", label: "Sparkles", keywords: ["shiny", "new", "great"] },
  { value: "🚀", label: "Rocket", keywords: ["launch", "fast", "ship"] },
  { value: "☕", label: "Hot Drink", keywords: ["coffee", "tea", "break"] },
  { value: "🍕", label: "Pizza", keywords: ["lunch", "food"] },
  { value: "🌮", label: "Taco", keywords: ["lunch", "food"] },
  { value: "🤔", label: "Thinking Face", keywords: ["hmm", "question"] },
  { value: "😴", label: "Sleeping Face", keywords: ["tired", "zzz"] },
  { value: "💯", label: "Hundred Points", keywords: ["perfect", "agree"] },
  { value: "✅", label: "Check Mark", keywords: ["done", "yes"] },
]

const others: Record<string, number> = { "🎂": 2, "🙌": 1 }

const startsWith = (text: string, query: string) =>
  text.toLowerCase().startsWith(query)

function score(item: ListItem, query: string) {
  const typed = query.trim().toLowerCase()
  if (startsWith(item.label, typed)) {
    return 3
  }
  if (item.label.split(" ").some((word) => startsWith(word, typed))) {
    return 2
  }
  return item.keywords?.some((keyword) => startsWith(keyword, typed)) ? 1 : 0
}

type EmojiSearchState = {
  value: string[]
  query: string
  highlighted: string | null
}

type EmojiSearchOptions = {
  defaultValue?: string[]
  onValueChange?: (
    value: string[],
    details: ChangeDetails<"item-press">
  ) => void
}

const emojiSearch = definePrimitive({
  name: "emoji-search",
  options: { defaultValue: "list", onValueChange: "callback" },
  state: (options: EmojiSearchOptions): EmojiSearchState => ({
    value: options.defaultValue ?? [],
    query: "",
    highlighted: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const listbox = createListbox(context, {
      key: "highlighted",
      focus: "virtual",
      items: () => emoji,
      query: () => store.get().query,
      filter: () => score,
    })
    const toggle = (key: string, event?: Event) => {
      const { value } = store.get()
      change(
        "value",
        value.includes(key)
          ? value.filter((other) => other !== key)
          : [...value, key],
        { reason: "item-press", event }
      )
    }
    return {
      listbox,
      toggle,
      search(query: string) {
        store.set({ query })
        listbox.move("first")
      },
      keydown(event: KeyboardEvent) {
        const { highlighted } = store.get()
        if (event.key === "Enter" && highlighted !== null) {
          event.preventDefault()
          toggle(highlighted, event)
          return
        }
        listbox.keydown(event)
      },
      hover(key: string, event: PointerEvent) {
        if (event.pointerType !== "touch" && store.get().highlighted !== key) {
          listbox.highlight(key, { event })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    input: slot({
      attrs: (state, { id, api }) => ({
        role: "combobox",
        "aria-expanded": "true",
        "aria-controls": `${id}-list`,
        "aria-autocomplete": "list",
        "aria-activedescendant": api.listbox.activeId(state),
      }),
      on: {
        input: (event, { api }) =>
          api.search((event.target as HTMLInputElement).value),
        keydown: (event, { api }) => api.keydown(event),
      },
    }),
    list: slot<object, { items: ListItem[] }>({
      state: (_state, { api }) => ({
        items: api.listbox.items() as ListItem[],
      }),
      attrs: (_state, { id }) => ({
        id: `${id}-list`,
        role: "listbox",
        "aria-multiselectable": "true",
      }),
    }),
    option: slot<{ value: string }>({
      role: "option",
      focus: "active-descendant",
      props: { value: "string" },
      selects: selects({ highlighted: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        ...part.api.listbox.attrs(state, part),
        "aria-selected": String(state.value.includes(part.key)),
      }),
      press: ({ key, api }, event) => api.toggle(key, event),
      on: {
        pointerdown: (event) => event.preventDefault(),
        pointermove: (event, { key, api }) => api.hover(key, event),
      },
      bind: (el, part) => part.api.listbox.bind(el, part),
    }),
    empty: slot({
      present: (_state, { api }) => api.listbox.count() === 0,
    }),
  }),
})

const parts = createParts(emojiSearch, {
  root: "div",
  input: "input",
  list: "div",
  option: "div",
  empty: "p",
})

const EmojiSearch = parts.Root

const EmojiSearchInput = parts.Input

const EmojiSearchList = parts.List

const EmojiSearchOption = parts.Option

const EmojiSearchEmpty = parts.Empty

function Example() {
  const [mine, setMine] = React.useState(["🎂"])
  const shown = [...new Set([...Object.keys(others), ...mine])]
  return (
    <div data-slot="emoji-post">
      <div data-slot="emoji-post-message">
        <strong>Maya</strong>
        <p>The cake is in the kitchen. Help yourself!</p>
        <ul aria-label="Reactions">
          {shown.map((symbol) => (
            <li key={symbol} data-mine={mine.includes(symbol) ? "" : undefined}>
              {symbol}
              <span>
                {(others[symbol] ?? 0) + (mine.includes(symbol) ? 1 : 0)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <EmojiSearch defaultValue={mine} onValueChange={setMine}>
        <EmojiSearchInput
          aria-label="Search emoji"
          placeholder="Add a reaction"
        />
        <EmojiSearchList aria-label="Emoji">
          {({ items }) =>
            items.map((item) => (
              <EmojiSearchOption key={item.value} value={item.value}>
                <span aria-hidden="true">{item.value}</span>
                {item.label}
                <CheckIcon aria-hidden="true" />
              </EmojiSearchOption>
            ))
          }
        </EmojiSearchList>
        <EmojiSearchEmpty>No emoji match your search.</EmojiSearchEmpty>
      </EmojiSearch>
    </div>
  )
}

export { Example }
