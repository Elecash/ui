import * as React from "react"
import {
  createChange,
  createMove,
  createRovingFocus,
  css,
  definePrimitive,
  live,
  spatialMove,
  type MoveDraft,
  type MovePoint,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const notes: Record<string, { text: string; color: string; at: MovePoint }> = {
  venue: { text: "Book the venue", color: "#f5c542", at: { x: -120, y: 32 } },
  invites: { text: "Send invites", color: "#7cc4f8", at: { x: 8, y: 48 } },
  cake: { text: "Order the cake", color: "#f59bb5", at: { x: -104, y: 168 } },
  playlist: {
    text: "Make a playlist",
    color: "#8fd694",
    at: { x: 16, y: 184 },
  },
}

type BoardState = {
  positions: Record<string, MovePoint>
  order: string[]
  focused: string | null
  moving: MoveDraft | null
}

const board = definePrimitive({
  name: "stickies",
  state: (): BoardState => ({
    positions: Object.fromEntries(
      Object.entries(notes).map(([key, note]) => [key, note.at])
    ),
    order: Object.keys(notes),
    focused: null,
    moving: null,
  }),
  live: ["moving"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    return {
      roving: createRovingFocus<BoardState, { value: string }>(context, {
        slot: "note",
        key: "focused",
        move: spatialMove(),
      }),
      move: createMove<BoardState>(context, {
        key: "positions",
        draft: "moving",
        set: (value, details) => change("positions", value, details),
        step: () => 8,
        bounds: () => {
          const board = context.element("root")!
          const half = board.clientWidth / 2
          return {
            minX: -half,
            minY: 0,
            maxX: half - 112,
            maxY: board.clientHeight - 88,
          }
        },
        label: (key) => notes[key].text,
        message: ({ label }) => `${label} moved.`,
      }),
      raise(key: string) {
        const order = store.get().order.filter((other) => other !== key)
        store.set({ order: [...order, key] })
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: () => ({ role: "group", style: "position:relative" }),
    }),
    note: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const at = state.positions[part.key]
        return {
          role: "group",
          "aria-roledescription": "note",
          "aria-label": notes[part.key].text,
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            position: "absolute",
            left: `calc(50% + ${at.x}px)`,
            top: `${at.y}px`,
            "z-index": String(state.order.indexOf(part.key)),
            "--note": notes[part.key].color,
            "touch-action": "none",
          }),
        }
      },
      live: live<BoardState, any, { value: string }>((state, { api, key }) => ({
        "data-dragging": api.move.dragging(state, key) ? "" : undefined,
        style: api.move.style(state, key),
      })),
      on: {
        keydown: (event, { el, api, key }) =>
          api.move.keydown(event, key) || api.roving.keydown(event, el!),
        pointerdown: (event, { el, api, key }) => {
          api.raise(key)
          api.move.pointerdown(event, key, el!)
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(board, { root: "div", note: "div" })

const Board = parts.Root

const BoardNote = parts.Note

function Example() {
  return (
    <Board aria-label="Party planning board">
      {Object.entries(notes).map(([key, note]) => (
        <BoardNote key={key} value={key}>
          {note.text}
        </BoardNote>
      ))}
    </Board>
  )
}

export { Example }
