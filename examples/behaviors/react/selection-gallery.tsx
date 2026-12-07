import * as React from "react"
import {
  createChange,
  createRovingFocus,
  createSelection,
  css,
  definePrimitive,
  selects,
  spatialMove,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const photos: Record<string, { title: string; sky: string; land: string }> = {
  dunes: { title: "Dunes at noon", sky: "#f4d9a8", land: "#c98d4e" },
  harbor: { title: "Harbor at dawn", sky: "#f7c9b6", land: "#56708c" },
  meadow: { title: "Spring meadow", sky: "#bfe3f2", land: "#6fae5c" },
  pines: { title: "Pine ridge", sky: "#cfe0d6", land: "#2f5d50" },
  canyon: { title: "Red canyon", sky: "#f9d7a0", land: "#b5533c" },
  glacier: { title: "Glacier lake", sky: "#d7ecf7", land: "#7fb2c9" },
  dusk: { title: "City at dusk", sky: "#c9b6e4", land: "#47406b" },
  orchard: { title: "Orchard in fall", sky: "#f2e3b3", land: "#c7702f" },
  shore: { title: "Quiet shore", sky: "#bfe9e4", land: "#d8c39a" },
  moor: { title: "Misty moor", sky: "#d9dde0", land: "#7c8a72" },
  cliffs: { title: "Sea cliffs", sky: "#a9d3f0", land: "#8d8f98" },
  lavender: { title: "Lavender field", sky: "#f3cfdc", land: "#8566b0" },
}

const limit = 4

const counted = (count: number) =>
  `${count} ${count === 1 ? "photo" : "photos"}`

type AlbumState = { value: string[]; focused: string | null; shared: number }

const album = definePrimitive({
  name: "snapshots",
  state: (): AlbumState => ({ value: [], focused: null, shared: 0 }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<AlbumState, { value: string }>(context, {
      slot: "photo",
      key: "focused",
      move: spatialMove(),
    })
    const selection = createSelection(context, {
      key: "value",
      set: (value, details) =>
        value.length <= limit && change("value", value, details),
      order: () => roving.items().map((item) => item.key),
      multiple: () => true,
    })
    return {
      roving,
      press(event: MouseEvent, key: string) {
        const why = { reason: "item-press" as const, event }
        if (event.shiftKey) {
          selection.extend(key, why)
        } else {
          selection.toggle(key, why)
        }
      },
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault()
          selection.toggle(key, { reason: "item-press", event })
        } else if (event.key === "Escape") {
          change("value", [], { reason: "escape-key", event })
        } else {
          const moved = roving.keydown(event, el)
          if (moved?.shift) {
            selection.extend(moved.key, {
              from: moved.from,
              reason: "list-navigation",
              event,
            })
          } else if (moved) {
            selection.setAnchor(moved.key)
          } else if (event.key.startsWith("Arrow")) {
            event.preventDefault()
          }
        }
      },
      share() {
        const { value } = store.get()
        if (value.length) {
          store.set({ shared: value.length })
          change("value", [], { reason: "imperative" })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { picked: number; shared: number }>({
      state: (state) => ({ picked: state.value.length, shared: state.shared }),
    }),
    grid: slot({
      attrs: () => ({ role: "listbox", "aria-multiselectable": "true" }),
    }),
    photo: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => {
        const pick = state.value.indexOf(part.key)
        const full = state.value.length === limit
        return {
          role: "option",
          "aria-label": photos[part.key].title,
          "aria-selected": String(pick !== -1),
          "aria-disabled": full && pick === -1 ? "true" : undefined,
          "data-pick": pick === -1 ? undefined : String(pick + 1),
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            "--sky": photos[part.key].sky,
            "--land": photos[part.key].land,
          }),
        }
      },
      on: {
        click: (event, { api, key }) => api.press(event, key),
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    share: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.value.length ? undefined : "true",
      }),
      press: ({ api }) => api.share(),
    }),
  }),
})

const parts = createParts(album, {
  root: "div",
  grid: "div",
  photo: "div",
  share: "button",
})

const Album = parts.Root

const AlbumGrid = parts.Grid

const AlbumPhoto = parts.Photo

const AlbumShare = parts.Share

function Example() {
  return (
    <Album>
      {({ picked, shared }) => (
        <>
          <AlbumGrid aria-label="Photos to share">
            {Object.keys(photos).map((key) => (
              <AlbumPhoto key={key} value={key} />
            ))}
          </AlbumGrid>
          <div data-slot="snapshots-bar">
            <span data-slot="hint" role="status">
              {picked
                ? `${picked} of ${limit} picked`
                : shared
                  ? `Shared ${counted(shared)}.`
                  : `Pick up to ${counted(limit)}.`}
            </span>
            <AlbumShare data-variant="solid">Share Photos</AlbumShare>
          </div>
        </>
      )}
    </Album>
  )
}

export { Example }
