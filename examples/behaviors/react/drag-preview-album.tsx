import * as React from "react"
import {
  announce,
  bindDrag,
  bindDragPreview,
  createChange,
  createRovingFocus,
  css,
  definePrimitive,
  dragThreshold,
  spatialMove,
  type DragPreview,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const photos: Record<string, { title: string; sky: string; land: string }> = {
  fog: { title: "Morning fog", sky: "#d9dde0", land: "#7c8a72" },
  harbor: { title: "Harbor lights", sky: "#f7c9b6", land: "#56708c" },
  tide: { title: "Tide pools", sky: "#bfe9e4", land: "#d8c39a" },
  canyon: { title: "Canyon trail", sky: "#f9d7a0", land: "#b5533c" },
  cabin: { title: "Lake cabin", sky: "#bfe3f2", land: "#2f5d50" },
  flowers: { title: "Wildflowers", sky: "#f3cfdc", land: "#8566b0" },
  market: { title: "Night market", sky: "#c9b6e4", land: "#47406b" },
  ridge: { title: "Snowy ridge", sky: "#d7ecf7", land: "#7fb2c9" },
  bridge: { title: "Old bridge", sky: "#eadccb", land: "#6b5a4a" },
  dunes: { title: "Desert dunes", sky: "#fbe3b8", land: "#d08c4f" },
  forest: { title: "Pine forest", sky: "#cfe3d4", land: "#3d6b4f" },
  rooftops: { title: "City rooftops", sky: "#f6b8a0", land: "#7a4a6b" },
}

const names: Record<string, string> = {
  favorites: "Favorites",
  trip: "Road trip",
  family: "Family",
}

const counted = (count: number) =>
  `${count} ${count === 1 ? "photo" : "photos"}`

type RollState = {
  albums: Record<string, string[]>
  selected: string[]
  focused: string | null
  dragging: string[]
  over: string | null
}

const roll = definePrimitive({
  name: "camera-roll",
  state: (): RollState => ({
    albums: { favorites: ["harbor"], trip: [], family: [] },
    selected: [],
    focused: null,
    dragging: [],
    over: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<RollState, { value: string }>(context, {
      slot: "photo",
      key: "focused",
      move: spatialMove(),
    })
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())
    const albumAt = (x: number, y: number) =>
      Object.keys(names).find((album) => {
        const box = context.element("album", album)!.getBoundingClientRect()
        return (
          x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
        )
      }) ?? null
    const addTo = (
      album: string,
      keys: string[],
      details: { reason: "drag" | "item-press"; event?: Event }
    ) => {
      const { albums } = store.get()
      const added = keys.filter((key) => !albums[album].includes(key))
      const next = { ...albums, [album]: [...albums[album], ...added] }
      if (added.length && !change("albums", next, details)) {
        return
      }
      store.set({
        selected: store.get().selected.filter((key) => !keys.includes(key)),
      })
      announce(
        added.length
          ? `${counted(added.length)} added to ${names[album]}.`
          : `Already in ${names[album]}.`
      )
    }
    return {
      roving,
      toggle(key: string) {
        const { selected } = store.get()
        store.set({
          selected: selected.includes(key)
            ? selected.filter((other) => other !== key)
            : [...selected, key],
        })
      },
      clear: () => store.set({ selected: [] }),
      press(album: string, event?: Event) {
        const { selected } = store.get()
        if (selected.length) {
          addTo(album, selected, { reason: "item-press", event })
        } else {
          announce("Select photos first.")
        }
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        const { selected } = store.get()
        const keys = selected.includes(key) ? selected : [key]
        let preview: DragPreview | undefined
        stop?.()
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, {
              x: event.clientX,
              y: event.clientY,
            })
            if (keys.length > 1) {
              preview.el.setAttribute("data-drag-count", String(keys.length))
            }
            store.set({ dragging: keys })
          },
          onMove: ({ x, y }) => {
            preview?.move(x, y)
            store.set({ over: albumAt(x, y) })
          },
          onEnd: (end, canceled) => {
            const { over } = store.get()
            stop?.()
            if (over && !canceled) {
              addTo(over, keys, { reason: "drag", event: end })
            }
          },
        })
        stop = () => {
          release()
          preview?.remove()
          stop = undefined
          if (preview) {
            store.set({ dragging: [], over: null })
          }
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { albums: Record<string, string[]> }>({
      state: (state) => ({ albums: state.albums }),
    }),
    photos: slot({
      attrs: () => ({ role: "listbox", "aria-multiselectable": "true" }),
    }),
    photo: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-label": photos[part.key].title,
        "aria-selected": String(state.selected.includes(part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": state.dragging.includes(part.key) ? "" : undefined,
        style: css({
          "--sky": photos[part.key].sky,
          "--land": photos[part.key].land,
          "touch-action": "none",
          "user-select": "none",
        }),
      }),
      on: {
        click: (_event, { api, key }) => api.toggle(key),
        keydown: (event, { el, api, key }) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault()
            api.toggle(key)
          } else if (event.key === "Escape") {
            api.clear()
          } else {
            api.roving.keydown(event, el!)
          }
        },
        pointerdown: (event, { el, api, key }) =>
          api.pointerdown(event, key, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    album: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => {
        const cover = photos[state.albums[key].at(-1)!]
        return {
          type: "button",
          "aria-label": state.selected.length
            ? `Add ${counted(state.selected.length)} to ${names[key]}`
            : `${names[key]}, ${counted(state.albums[key].length)}`,
          "data-over": state.over === key ? "" : undefined,
          style: css({ "--sky": cover?.sky, "--land": cover?.land }),
        }
      },
      press: ({ api, key }, event) => api.press(key, event),
    }),
  }),
})

const parts = createParts(roll, {
  root: "div",
  photos: "div",
  photo: "div",
  album: "button",
})

const Roll = parts.Root

const RollPhotos = parts.Photos

const RollPhoto = parts.Photo

const RollAlbum = parts.Album

function Example() {
  return (
    <Roll>
      {({ albums }) => (
        <>
          <RollPhotos aria-label="Library">
            {Object.keys(photos).map((key) => (
              <RollPhoto key={key} value={key}>
                <CheckIcon aria-hidden="true" />
              </RollPhoto>
            ))}
          </RollPhotos>
          <div data-slot="camera-roll-albums" role="group" aria-label="Albums">
            {Object.entries(names).map(([key, name]) => (
              <RollAlbum key={key} value={key}>
                <span data-slot="camera-roll-cover" />
                {name}
                <span data-slot="hint">{counted(albums[key].length)}</span>
              </RollAlbum>
            ))}
          </div>
        </>
      )}
    </Roll>
  )
}

export { Example }
