import * as React from "react"
import {
  createChange,
  createReorder,
  createRovingFocus,
  css,
  definePrimitive,
  reorderMessage,
  type ReorderDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { AudioLinesIcon } from "lucide-react"

const playing = { title: "Slow Morning", artist: "Noor", color: "#f5c542" }

const songs: Record<
  string,
  { title: string; artist: string; length: string; color: string }
> = {
  boats: {
    title: "Paper Boats",
    artist: "Lena",
    length: "3:24",
    color: "#7cc4f8",
  },
  bus: {
    title: "Night Bus Home",
    artist: "Theo",
    length: "4:02",
    color: "#b9a3f5",
  },
  honey: {
    title: "Salt and Honey",
    artist: "Amara",
    length: "2:51",
    color: "#f59bb5",
  },
  windows: {
    title: "Open Windows",
    artist: "Jonas",
    length: "3:37",
    color: "#8fd694",
  },
  kites: {
    title: "Kite Weather",
    artist: "Mei",
    length: "3:09",
    color: "#f7a86b",
  },
}

type PlayQueueState = {
  value: string[]
  focused: string | null
  moving: ReorderDraft | null
}

const playQueue = definePrimitive({
  name: "playqueue",
  state: (): PlayQueueState => ({
    value: Object.keys(songs),
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      roving: createRovingFocus<PlayQueueState, { value: string }>(context, {
        slot: "song",
        key: "focused",
      }),
      reorder: createReorder<PlayQueueState>(context, {
        slot: "song",
        key: "value",
        draft: "moving",
        set: (value, details) => change("value", value, details),
        label: (key) => songs[key].title,
        message: (message) =>
          message.type === "drop" && message.position === 1
            ? `${message.label} plays next.`
            : reorderMessage(message),
      }),
    }
  },
  slots: (slot) => ({
    root: slot<object, { order: string[] }>({
      state: (state, { api }) => ({ order: api.reorder.order(state) }),
    }),
    list: slot({
      attrs: (state) => ({
        role: "listbox",
        "aria-roledescription": "sortable list",
        style: css({ "--count": state.value.length }),
      }),
    }),
    song: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-roledescription": "sortable item",
        "aria-selected": String(part.api.reorder.moving(state, part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": part.api.reorder.dragging(state, part.key)
          ? ""
          : undefined,
        style: css({
          "--index": part.api.reorder.order(state).indexOf(part.key),
          "touch-action": "none",
        }),
      }),
      on: {
        keydown: (event, { el, api, key }) =>
          api.reorder.keydown(event, key) || api.roving.keydown(event, el!),
        pointerdown: (event, { api, key }) =>
          api.reorder.pointerdown(event, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.reorder.bind(el, part),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
  }),
})

const parts = createParts(playQueue, {
  root: "div",
  list: "div",
  song: "div",
})

const PlayQueue = parts.Root

const PlayQueueList = parts.List

const PlayQueueSong = parts.Song

function Example() {
  const hint = React.useId()
  return (
    <PlayQueue>
      {({ order }) => (
        <>
          <div data-slot="playqueue-now">
            <span
              data-slot="playqueue-cover"
              style={{ "--cover": playing.color } as React.CSSProperties}
            >
              <AudioLinesIcon aria-hidden="true" />
            </span>
            <div data-slot="playqueue-text">
              <span data-slot="hint">Now Playing</span>
              <strong>{playing.title}</strong>
              <span data-slot="hint">{playing.artist}</span>
            </div>
          </div>
          <div data-slot="playqueue-next">
            <h3>Next Up</h3>
            <PlayQueueList aria-label="Next up">
              {order.map((key) => (
                <PlayQueueSong key={key} value={key} aria-describedby={hint}>
                  <span
                    data-slot="playqueue-cover"
                    style={
                      { "--cover": songs[key].color } as React.CSSProperties
                    }
                  />
                  <div data-slot="playqueue-text">
                    <span>{songs[key].title}</span>
                    <span data-slot="hint">{songs[key].artist}</span>
                  </div>
                  <span data-slot="hint">{songs[key].length}</span>
                </PlayQueueSong>
              ))}
            </PlayQueueList>
            <span id={hint} data-slot="visually-hidden">
              Press Space to pick up a song, the arrow keys to move it, and
              Space to drop it.
            </span>
          </div>
        </>
      )}
    </PlayQueue>
  )
}

export { Example }
