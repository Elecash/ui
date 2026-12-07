import * as React from "react"
import {
  connectMessage,
  createChange,
  createConnect,
  createRovingFocus,
  css,
  definePrimitive,
  live,
  spatialMove,
  type ConnectDraft,
} from "@ui-sdk/core"
import { RotateCcw } from "lucide-react"
import { Button } from "@ui-sdk/react/button"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const words: Record<string, string> = {
  brisk: "Brisk",
  candid: "Candid",
  frugal: "Frugal",
  serene: "Serene",
}

const meanings: Record<string, string> = {
  frugal: "Careful with money",
  serene: "Calm and peaceful",
  candid: "Honest and direct",
  brisk: "Quick and full of energy",
}

const board = { height: 212, row: 56, card: 44, bend: 6 }

type Pair = { word: string; meaning: string }

type MatchState = {
  pairs: Pair[]
  checked: boolean
  focused: string | null
  matching: ConnectDraft | null
}

const isWord = (key: string) => key.startsWith("word:")

const idOf = (key: string) => key.slice(key.indexOf(":") + 1)

function anchorOf(key: string) {
  const list = Object.keys(isWord(key) ? words : meanings)
  const y = list.indexOf(idOf(key)) * board.row + board.card / 2
  return isWord(key)
    ? { x: 34, y, bend: board.bend }
    : { x: 50, y, bend: -board.bend }
}

function curve(
  from: { x: number; y: number; bend: number },
  to: { x: number; y: number; bend?: number }
) {
  return `M${from.x},${from.y} C${from.x + from.bend},${from.y} ${to.x + (to.bend ?? 0)},${to.y} ${to.x},${to.y}`
}

function pairOf(a: string, b: string) {
  return isWord(a)
    ? { word: idOf(a), meaning: idOf(b) }
    : { word: idOf(b), meaning: idOf(a) }
}

const match = definePrimitive({
  name: "vocab",
  state: (): MatchState => ({
    pairs: [],
    checked: false,
    focused: null,
    matching: null,
  }),
  live: ["matching"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const connect = createConnect<MatchState>(context, {
      slot: "card",
      draft: "matching",
      canConnect: (a, b) => {
        const pair = pairOf(a, b)
        return (
          isWord(a) !== isWord(b) &&
          !store
            .get()
            .pairs.some(
              (other) =>
                other.word === pair.word && other.meaning === pair.meaning
            )
        )
      },
      point: (clientX, clientY) => {
        const box = context.element("board")!.getBoundingClientRect()
        return {
          x: Math.min(
            100,
            Math.max(0, ((clientX - box.left) / box.width) * 100)
          ),
          y: Math.min(board.height, Math.max(0, clientY - box.top)),
        }
      },
      radius: () => context.element("board")!.clientWidth / 4,
      label: (key) => (isWord(key) ? words : meanings)[idOf(key)],
      message: (message, label) =>
        message.type === "start"
          ? `Matching ${label(message.from)}. Arrows choose a ${isWord(message.from) ? "meaning" : "word"}, Enter matches, Escape cancels.`
          : connectMessage(message, label),
      connect: (a, b, details) => {
        const pair = pairOf(a, b)
        const rest = store
          .get()
          .pairs.filter(
            (other) =>
              other.word !== pair.word && other.meaning !== pair.meaning
          )
        store.set({ checked: false })
        return change("pairs", [...rest, pair], details)
      },
    })
    const spatial = spatialMove()
    const roving = createRovingFocus<MatchState, { value: string }>(context, {
      slot: "card",
      key: "focused",
      move: (event, item) =>
        spatial(event, item) ??
        (event.key.startsWith("Arrow") ? item.from.key : undefined),
    })
    return {
      connect,
      roving,
      cardKeydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if (connect.keydown(event)) {
          return
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          connect.start(key)
        } else if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault()
          const id = idOf(key)
          const pairs = store
            .get()
            .pairs.filter((pair) =>
              isWord(key) ? pair.word !== id : pair.meaning !== id
            )
          store.set({ checked: false })
          change("pairs", pairs, { reason: "unmatch" })
        } else {
          roving.keydown(event, el)
        }
      },
      cardBlur() {
        if (store.get().matching?.keyboard) {
          connect.cancel()
        }
      },
      check() {
        store.set({ checked: true })
      },
      hint() {
        const { pairs } = store.get()
        const word = Object.keys(words).find(
          (id) => !pairs.some((pair) => pair.word === id && pair.meaning === id)
        )
        if (word && connect.start(`word:${word}`)) {
          connect.target(`meaning:${word}`)
          connect.commit({ reason: "connect-key" })
        }
      },
      reset() {
        connect.cancel()
        store.set({ checked: false })
        change("pairs", [], { reason: "reset" })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { pairs: Pair[]; checked: boolean }>({
      state: (state) => ({ pairs: state.pairs, checked: state.checked }),
    }),
    board: slot({
      attrs: () => ({ role: "group", style: "position:relative" }),
    }),
    card: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const word = isWord(part.key)
        const pair = state.pairs.find(
          (other) => (word ? other.word : other.meaning) === idOf(part.key)
        )
        const partner =
          pair && (word ? meanings[pair.meaning] : words[pair.word])
        const result =
          state.checked && pair
            ? pair.word === pair.meaning
              ? "right"
              : "wrong"
            : undefined
        const anchor = anchorOf(part.key)
        return {
          role: "button",
          "aria-description": `${partner ? `Matched with ${partner}.` : "Not matched."}${
            result ? (result === "right" ? " Right." : " Wrong.") : ""
          } Enter starts a match.`,
          "data-side": word ? "word" : "meaning",
          "data-result": result,
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            position: "absolute",
            left: word ? "0" : `${anchor.x}%`,
            top: `${anchor.y - board.card / 2}px`,
            "touch-action": "none",
          }),
        }
      },
      live: live<MatchState, any, { value: string }>((state, { api, key }) => ({
        "data-connect": api.connect.role(state, key),
      })),
      on: {
        keydown: (event, { el, api, key }) => api.cardKeydown(event, el!, key),
        blur: (_event, { api }) => api.cardBlur(),
        pointerdown: (event, { el, api, key }) =>
          api.connect.pointerdown(event, key, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    line: slot<{ value: string; meaning: string }>({
      props: { value: "string", meaning: "string" },
      attrs: (state, { key, props }) => ({
        d: curve(anchorOf(`word:${key}`), anchorOf(`meaning:${props.meaning}`)),
        "data-result": state.checked
          ? key === props.meaning
            ? "right"
            : "wrong"
          : undefined,
      }),
    }),
    draft: slot({
      live: live<MatchState, any, object>((state) => {
        const draft = state.matching
        if (!draft) {
          return { d: "" }
        }
        return {
          d: curve(anchorOf(draft.from), draft.to ? anchorOf(draft.to) : draft),
        }
      }),
    }),
    check: slot({
      attrs: (state) => ({
        type: "button",
        disabled: state.pairs.length === 0 ? "" : undefined,
      }),
      press: ({ api }) => api.check(),
    }),
    hint: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.hint(),
    }),
    reset: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.reset(),
    }),
  }),
})

const parts = createParts(match, {
  root: "div",
  board: "div",
  card: "div",
  draft: "path",
  check: "button",
  hint: "button",
  reset: "button",
})

const Match = parts.Root

const MatchBoard = parts.Board

const MatchCard = parts.Card

const MatchDraft = parts.Draft

const MatchCheck = parts.Check

const MatchHint = parts.Hint

const MatchReset = parts.Reset

function MatchLine({ pair, ...props }: { pair: Pair } & PartProps<"path">) {
  return usePart(
    match,
    "line",
    { value: pair.word, meaning: pair.meaning },
    props,
    "path"
  )
}

function Example() {
  return (
    <Match>
      {({ pairs, checked }) => (
        <>
          <div data-slot="controls">
            <MatchCheck render={<Button data-size="sm" />}>
              Check Answers
            </MatchCheck>
            <MatchHint render={<Button data-size="sm" data-variant="ghost" />}>
              Hint
            </MatchHint>
            <MatchReset
              aria-label="Start over"
              render={<Button data-size="sm" data-variant="ghost" />}
            >
              <RotateCcw aria-hidden="true" />
            </MatchReset>
          </div>
          <MatchBoard aria-label="Match each word to its meaning">
            <svg
              data-slot="vocab-lines"
              viewBox={`0 0 100 ${board.height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {pairs.map((pair) => (
                <MatchLine key={pair.word} pair={pair} />
              ))}
              <MatchDraft />
            </svg>
            {Object.entries(words).map(([id, word]) => (
              <MatchCard key={id} value={`word:${id}`}>
                {word}
              </MatchCard>
            ))}
            {Object.entries(meanings).map(([id, meaning]) => (
              <MatchCard key={id} value={`meaning:${id}`}>
                {meaning}
              </MatchCard>
            ))}
          </MatchBoard>
          <p data-slot="output" role="status">
            {checked
              ? `${pairs.filter((pair) => pair.word === pair.meaning).length} of ${Object.keys(words).length} right.`
              : `${pairs.length} of ${Object.keys(words).length} matched.`}
          </p>
        </>
      )}
    </Match>
  )
}

export { Example }
