import * as React from "react"
import {
  createChange,
  createReorder,
  createRovingFocus,
  definePrimitive,
  type ReorderDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { GripVerticalIcon } from "lucide-react"

const episodes: Record<string, { title: string; length: string }> = {
  bread: { title: "Bread for Beginners", length: "42 min" },
  maps: { title: "How Maps Get Made", length: "38 min" },
  tea: { title: "A Short History of Tea", length: "51 min" },
  cats: { title: "Why Cats Purr", length: "24 min" },
  sky: { title: "The Night Sky in Winter", length: "47 min" },
  balcony: { title: "Gardening on a Balcony", length: "33 min" },
  whistle: { title: "Learning to Whistle", length: "19 min" },
  bicycle: { title: "The Story of the Bicycle", length: "56 min" },
  soup: { title: "Soup Season", length: "28 min" },
  bridges: { title: "How Bridges Stay Up", length: "44 min" },
  birds: { title: "Birds You Hear at Dawn", length: "36 min" },
  chair: { title: "Fixing a Wobbly Chair", length: "22 min" },
  blue: { title: "The Color Blue", length: "41 min" },
  trains: { title: "Trains Across the Mountains", length: "58 min" },
  pickles: { title: "Pickles, Explained", length: "27 min" },
  clouds: { title: "A Field Guide to Clouds", length: "35 min" },
}

type UpNextState = {
  value: string[]
  focused: string | null
  moving: ReorderDraft | null
}

const upNext = definePrimitive({
  name: "upnext",
  state: (): UpNextState => ({
    value: Object.keys(episodes),
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      reveal() {
        requestAnimationFrame(() =>
          context
            .element("episode", context.store.get().focused ?? undefined)
            ?.scrollIntoView({ block: "nearest" })
        )
      },
      roving: createRovingFocus<UpNextState, { value: string }>(context, {
        slot: "episode",
        key: "focused",
      }),
      reorder: createReorder<UpNextState>(context, {
        slot: "episode",
        key: "value",
        draft: "moving",
        set: (value, details) => change("value", value, details),
        preview: true,
        createAutoScroll: { edge: 40, speed: 8 },
        label: (key) => episodes[key].title,
      }),
    }
  },
  slots: (slot) => ({
    root: slot<object, { order: string[] }>({
      state: (state, { api }) => ({ order: api.reorder.order(state) }),
    }),
    list: slot({
      attrs: () => ({
        role: "listbox",
        "aria-roledescription": "sortable list",
      }),
    }),
    episode: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-roledescription": "sortable item",
        "aria-selected": String(part.api.reorder.moving(state, part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": part.api.reorder.dragging(state, part.key)
          ? ""
          : undefined,
        style: "user-select:none",
      }),
      on: {
        keydown: (event, { el, api, key }) => {
          if (
            api.reorder.keydown(event, key) ||
            api.roving.keydown(event, el!)
          ) {
            api.reveal()
          }
        },
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.reorder.bind(el, part),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
    handle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ "aria-hidden": "true", style: "touch-action:none" }),
      on: {
        pointerdown: (event, { api, key }) =>
          api.reorder.pointerdown(event, key),
      },
    }),
  }),
})

const parts = createParts(upNext, {
  root: "div",
  list: "div",
  episode: "div",
  handle: "span",
})

const UpNext = parts.Root

const UpNextList = parts.List

const UpNextEpisode = parts.Episode

const UpNextHandle = parts.Handle

function Example() {
  return (
    <UpNext>
      {({ order }) => (
        <>
          <div data-slot="upnext-head">
            <h3>Up Next</h3>
            <span>{order.length} episodes</span>
          </div>
          <UpNextList aria-label="Up next">
            {order.map((episode) => (
              <UpNextEpisode key={episode} value={episode}>
                <UpNextHandle value={episode}>
                  <GripVerticalIcon aria-hidden="true" />
                </UpNextHandle>
                <span data-slot="upnext-title">{episodes[episode].title}</span>
                <span data-slot="upnext-length">
                  {episodes[episode].length}
                </span>
              </UpNextEpisode>
            ))}
          </UpNextList>
        </>
      )}
    </UpNext>
  )
}

export { Example }
