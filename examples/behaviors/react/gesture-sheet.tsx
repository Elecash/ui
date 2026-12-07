import * as React from "react"
import {
  bindDrag,
  css,
  definePrimitive,
  dragThreshold,
  live,
} from "@ui-sdk/core"
import {
  createVelocityTracker,
  projectDistance,
  rubberBand,
  solveSpring,
} from "@ui-sdk/core/gesture"
import { createParts } from "@ui-sdk/react/primitive"
import { BookOpenIcon, CoffeeIcon, TreesIcon, UtensilsIcon } from "lucide-react"

const places = [
  {
    name: "Little Fern Café",
    kind: "Coffee",
    distance: "200 m",
    icon: CoffeeIcon,
  },
  { name: "Riverside Park", kind: "Park", distance: "450 m", icon: TreesIcon },
  { name: "Night Market", kind: "Food", distance: "600 m", icon: UtensilsIcon },
  {
    name: "Corner Books",
    kind: "Books",
    distance: "800 m",
    icon: BookOpenIcon,
  },
]

const sizes = ["Collapsed", "Half open", "Open"]

const peek = 76

const half = 0.5

const stretch = 40

type PlacesState = {
  size: number
  offset: number | null
}

const placesSheet = definePrimitive({
  name: "places",
  state: (): PlacesState => ({ size: 0, offset: null }),
  live: ["offset"],
  api: (context) => {
    const { store } = context
    const velocity = createVelocityTracker({ maxSpeed: 3 })
    let stop: (() => void) | undefined
    let frame = 0
    context.onDestroy(() => {
      stop?.()
      cancelAnimationFrame(frame)
    })

    function offsets() {
      const height = context.element("sheet")!.offsetHeight
      return [height - peek, height * half, 0]
    }

    function settle(size: number, speed: number) {
      cancelAnimationFrame(frame)
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return store.set({ size, offset: null })
      }
      const points = offsets()
      const target = points[size]
      const from = store.get().offset ?? points[store.get().size]
      store.set({ size, offset: from })
      const spring = solveSpring(0.45, 0.86, from - target, speed)
      const start = performance.now()
      const tick = () => {
        const t = performance.now() - start
        if (
          Math.abs(spring.position(t)) < 0.5 &&
          Math.abs(spring.velocity(t)) < 0.02
        ) {
          return store.set({ offset: null })
        }
        store.set({ offset: target + spring.position(t) })
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }

    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        cancelAnimationFrame(frame)
        velocity.reset()
        const points = offsets()
        const [closed, , open] = points
        const from = store.get().offset ?? points[store.get().size]
        let moved = false
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ y, event: move }) => {
            moved = true
            const pulled = from + y - event.clientY
            const offset =
              pulled < open
                ? open - rubberBand(open - pulled, stretch)
                : pulled > closed
                  ? closed + rubberBand(pulled - closed, stretch)
                  : pulled
            velocity.add(move.timeStamp, offset)
            store.set({ offset })
          },
          onEnd: (end, canceled) => {
            stop = undefined
            const { size, offset } = store.get()
            if (!moved) {
              return settle(size === 0 ? 1 : 0, 0)
            }
            if (canceled) {
              return settle(size, 0)
            }
            const speed = velocity.velocity(end.timeStamp)
            const projected = offset! + projectDistance(speed, 0.99)
            const distances = points.map((point) => Math.abs(point - projected))
            settle(distances.indexOf(Math.min(...distances)), speed)
          },
        })
      },
      keydown(event: KeyboardEvent) {
        const { size } = store.get()
        const last = sizes.length - 1
        const step = {
          ArrowUp: 1,
          ArrowRight: 1,
          PageUp: 1,
          ArrowDown: -1,
          ArrowLeft: -1,
          PageDown: -1,
          Home: -last,
          End: last,
        }[event.key]
        if (step === undefined) {
          return
        }
        event.preventDefault()
        const next = Math.min(Math.max(size + step, 0), last)
        if (next !== size) {
          settle(next, 0)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    sheet: slot({
      live: live<PlacesState, any, object>((state) => ({
        "data-moving": state.offset === null ? undefined : "",
        style: css({
          translate: `0 ${
            state.offset === null
              ? [`calc(100% - ${peek}px)`, `${half * 100}%`, "0px"][state.size]
              : `${state.offset}px`
          }`,
        }),
      })),
    }),
    header: slot({
      attrs: () => ({ style: css({ "touch-action": "none" }) }),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
      },
    }),
    grip: slot({
      attrs: (state) => ({
        role: "slider",
        tabindex: "0",
        "aria-orientation": "vertical",
        "aria-valuemin": "0",
        "aria-valuemax": String(sizes.length - 1),
        "aria-valuenow": String(state.size),
        "aria-valuetext": sizes[state.size],
      }),
      on: { keydown: (event, { api }) => api.keydown(event) },
    }),
    list: slot({
      attrs: (state) => ({ inert: state.size === 0 ? "" : undefined }),
    }),
  }),
})

const parts = createParts(placesSheet, {
  root: "div",
  sheet: "section",
  header: "div",
  grip: "div",
  list: "ul",
})

const Places = parts.Root

const PlacesSheet = parts.Sheet

const PlacesHeader = parts.Header

const PlacesGrip = parts.Grip

const PlacesList = parts.List

function Example() {
  const titleId = React.useId()
  return (
    <Places>
      <svg
        data-slot="places-map"
        viewBox="0 0 400 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <rect x="236" y="36" width="132" height="92" rx="12" />
        <polyline points="-10,250 90,210 170,232 260,190 410,214" />
        <path d="M-10 96H410M128 -10V330M300 -10V330M-10 168L410 132" />
        <circle cx="128" cy="96" r="7" />
        <circle cx="300" cy="82" r="7" />
        <circle cx="214" cy="146" r="7" />
        <circle cx="60" cy="152" r="7" />
      </svg>
      <PlacesSheet aria-labelledby={titleId}>
        <PlacesHeader>
          <PlacesGrip aria-label="Sheet size" />
          <h3 id={titleId}>Nearby</h3>
          <span data-slot="hint">{places.length} places within 1 km</span>
        </PlacesHeader>
        <PlacesList>
          {places.map((place) => (
            <li key={place.name}>
              <span data-slot="places-icon">
                <place.icon aria-hidden="true" />
              </span>
              <strong>{place.name}</strong>
              <span data-slot="hint">
                {place.kind} · {place.distance}
              </span>
            </li>
          ))}
        </PlacesList>
      </PlacesSheet>
    </Places>
  )
}

export { Example }
