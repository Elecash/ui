import * as React from "react"
import {
  announce,
  createRovingFocus,
  definePrimitive,
  selects,
  spatialMove,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const shelves = [
  {
    title: "Continue Watching",
    size: "wide",
    films: [
      { name: "The Paper Kite", note: "24 min left", color: "#7cc4f8" },
      { name: "Salt and Cedar", note: "1 hr 10 min left", color: "#f2a66b" },
      { name: "Quiet Orbit", note: "8 min left", color: "#b79cf2" },
      { name: "Lemon Street", note: "52 min left", color: "#f5c542" },
      { name: "Low Tide Club", note: "35 min left", color: "#6fd3c7" },
      { name: "Nine Lanterns", note: "1 hr 2 min left", color: "#f59bb5" },
    ],
  },
  {
    title: "New This Week",
    size: "tall",
    films: [
      { name: "Moth Season", note: "Drama", color: "#8fd694" },
      { name: "Tin Robot Summer", note: "Family", color: "#f5c542" },
      { name: "The Slow Train North", note: "Travel", color: "#7cc4f8" },
      { name: "Glass Garden", note: "Mystery", color: "#f59bb5" },
      { name: "Pocket Atlas", note: "Adventure", color: "#f2a66b" },
      { name: "Small Hours", note: "Comedy", color: "#b79cf2" },
      { name: "Copper Moon", note: "Western", color: "#e58a8a" },
      { name: "Bright Static", note: "Thriller", color: "#6fd3c7" },
      { name: "Winter Bees", note: "Nature", color: "#8fd694" },
      { name: "Third Floor Left", note: "Comedy", color: "#7cc4f8" },
    ],
  },
  {
    title: "Short Films",
    size: "small",
    films: [
      { name: "Kettle", note: "6 min", color: "#e58a8a" },
      { name: "Two Umbrellas", note: "11 min", color: "#6fd3c7" },
      { name: "Night Bus Home", note: "9 min", color: "#b79cf2" },
      { name: "Sandbox", note: "4 min", color: "#f5c542" },
      { name: "The Last Postcard", note: "14 min", color: "#f2a66b" },
      { name: "Fold", note: "7 min", color: "#f59bb5" },
      { name: "Paper Boats", note: "12 min", color: "#7cc4f8" },
      { name: "Echo Room", note: "5 min", color: "#8fd694" },
    ],
  },
]

type ShelvesState = { focused: string | null; saved: string[] }

type PosterProps = { value: string; shelf: number }

const home = definePrimitive({
  name: "shelves",
  state: (): ShelvesState => ({ focused: null, saved: ["Quiet Orbit"] }),
  api: (context) => {
    const { store } = context
    const nearest = spatialMove()
    return {
      roving: createRovingFocus<ShelvesState, PosterProps>(context, {
        slot: "poster",
        key: "focused",
        move: (event, { from, items, rtl }) => {
          const shelf =
            from.props.shelf + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0)
          const next = nearest(event, {
            from,
            items: items.filter((item) => item.props.shelf === shelf),
            rtl,
          })
          const arrow =
            event.key.startsWith("Arrow") && !event.ctrlKey && !event.metaKey
          return next ?? (arrow ? from.key : undefined)
        },
      }),
      toggle(key: string) {
        const { saved } = store.get()
        const isSaved = saved.includes(key)
        store.set({
          saved: isSaved
            ? saved.filter((other) => other !== key)
            : [...saved, key],
        })
        announce(
          isSaved ? `${key} removed from My List.` : `${key} added to My List.`
        )
      },
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "group" }) }),
    poster: slot<PosterProps>({
      props: { value: "string", shelf: "number" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        type: "button",
        "aria-pressed": String(state.saved.includes(part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      press: ({ el, api, key }) => {
        api.toggle(key)
        el?.scrollIntoView({ block: "nearest", inline: "nearest" })
      },
      on: { keydown: (event, { el, api }) => api.roving.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(home, { root: "div", poster: "button" })

const Shelves = parts.Root

const ShelvesPoster = parts.Poster

function Example() {
  return (
    <Shelves aria-label="Home">
      {shelves.map((shelf, index) => (
        <div key={shelf.title} data-slot="shelves-shelf">
          <h3>{shelf.title}</h3>
          <div
            role="group"
            aria-label={shelf.title}
            data-slot="shelves-row"
            data-size={shelf.size}
          >
            {shelf.films.map((film) => (
              <ShelvesPoster
                key={film.name}
                value={film.name}
                shelf={index}
                style={{ "--poster": film.color } as React.CSSProperties}
              >
                <CheckIcon aria-hidden="true" />
                {film.name}
                <span data-slot="hint">{film.note}</span>
              </ShelvesPoster>
            ))}
          </div>
        </div>
      ))}
    </Shelves>
  )
}

export { Example }
