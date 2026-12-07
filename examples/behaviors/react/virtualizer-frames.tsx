import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import {
  createVirtualizer,
  css,
  definePrimitive,
  type VirtualItem,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"

const scenes = [
  { name: "First Light", sky: 30, ground: 215, light: 0.76 },
  { name: "Harbor at Dawn", sky: 35, ground: 220, light: 0.8 },
  { name: "Fish Market", sky: 210, ground: 40, light: 0.86 },
  { name: "Train North", sky: 220, ground: 140, light: 0.8 },
  { name: "Wheat Fields", sky: 230, ground: 85, light: 0.88 },
  { name: "Storm", sky: 245, ground: 160, light: 0.52 },
  { name: "Lighthouse", sky: 280, ground: 230, light: 0.4 },
  { name: "Morning After", sky: 60, ground: 120, light: 0.9 },
  { name: "Mountain Road", sky: 200, ground: 150, light: 0.82 },
  { name: "Village Fair", sky: 25, ground: 60, light: 0.76 },
  { name: "Night Swim", sky: 255, ground: 210, light: 0.32 },
  { name: "Letters Home", sky: 45, ground: 30, light: 0.82 },
  { name: "Desert Crossing", sky: 70, ground: 55, light: 0.86 },
  { name: "Rooftops", sky: 15, ground: 280, light: 0.68 },
  { name: "Snowfall", sky: 225, ground: 230, light: 0.92 },
  { name: "Long Way Home", sky: 310, ground: 160, light: 0.62 },
  { name: "Sunset Pier", sky: 20, ground: 260, light: 0.7 },
  { name: "End Credits", sky: 265, ground: 250, light: 0.26 },
]

const sceneLength = 300

const frameCount = scenes.length * sceneLength

const frameWidth = 104

const sceneOf = (frame: number) => Math.floor(frame / sceneLength)

const timecode = (frame: number) => {
  const hours = Math.floor(frame / 3600)
  const minutes = String(Math.floor(frame / 60) % 60).padStart(2, "0")
  const seconds = String(frame % 60).padStart(2, "0")
  return hours ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`
}

const look = (frame: number) => {
  const { sky, ground, light } = scenes[sceneOf(frame)]
  const pan = (frame % sceneLength) / sceneLength
  return {
    "--sky": sky,
    "--ground": ground,
    "--light": light,
    "--pan": pan,
    "--sun-x": `${15 + pan * 70}%`,
    "--sun-y": `${58 - Math.sin(pan * Math.PI) * 34}%`,
  } as React.CSSProperties
}

type FilmstripState = {
  items: VirtualItem[]
  size: number
  current: number
}

const filmstrip = definePrimitive({
  name: "filmstrip",
  state: (): FilmstripState => ({ items: [], size: 0, current: 0 }),
  api: (context) => {
    const { store } = context
    const virtual = createVirtualizer({
      count: () => frameCount,
      estimate: () => frameWidth,
      horizontal: true,
      keep: () => [store.get().current],
    })
    context.onDestroy(
      virtual.subscribe(() =>
        store.set({ items: virtual.items(), size: virtual.size() })
      )
    )
    const show = (frame: number, align: "auto" | "center" = "auto") => {
      const current = Math.min(frameCount - 1, Math.max(0, frame))
      store.set({ current })
      virtual.scrollToIndex(current, { align })
    }
    return {
      virtual,
      show,
      scene(by: number) {
        const scene = sceneOf(store.get().current) + by
        if (scene >= 0 && scene < scenes.length) {
          show(scene * sceneLength, "center")
        }
      },
      keydown(event: KeyboardEvent) {
        const { current } = store.get()
        const strip = context.element("strip")
        const page = Math.max(
          1,
          Math.floor((strip?.clientWidth ?? 0) / frameWidth) - 1
        )
        const step = event.shiftKey ? 10 : 1
        if (event.altKey || event.ctrlKey || event.metaKey) {
          return
        }
        if (event.key === "ArrowRight") {
          show(current + step)
        } else if (event.key === "ArrowLeft") {
          show(current - step)
        } else if (event.key === "PageDown") {
          show(current + page)
        } else if (event.key === "PageUp") {
          show(current - page)
        } else if (event.key === "Home") {
          show(0)
        } else if (event.key === "End") {
          show(frameCount - 1)
        } else {
          return
        }
        event.preventDefault()
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { items: VirtualItem[]; current: number }>({
      state: (state) => ({ items: state.items, current: state.current }),
    }),
    strip: slot({
      attrs: (state, part) => ({
        role: "listbox",
        tabindex: "0",
        "aria-orientation": "horizontal",
        "aria-activedescendant": `${part.id}-${state.current}`,
        style: css({ overflow: "auto hidden" }),
      }),
      on: {
        keydown: (event, { api }) => api.keydown(event),
        wheel: (event, { el }) => {
          if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
            return
          }
          const before = el!.scrollLeft
          el!.scrollLeft += event.deltaY
          if (el!.scrollLeft !== before) {
            event.preventDefault()
          }
        },
      },
      bind: (el, { api }) => api.virtual.connect(el),
    }),
    reel: slot({
      attrs: (state) => ({
        style: css({
          position: "relative",
          width: `${state.size}px`,
          height: "100%",
        }),
      }),
    }),
    frame: slot<{ value: string; index: number; start: number }>({
      props: { value: "string", index: "number", start: "number" },
      attrs: (state, { id, props }) => ({
        role: "option",
        id: `${id}-${props.index}`,
        "aria-selected": String(state.current === props.index),
        "aria-setsize": String(frameCount),
        "aria-posinset": String(props.index + 1),
        style: css({
          position: "absolute",
          top: "0",
          bottom: "0",
          left: "0",
          width: `${frameWidth}px`,
          transform: `translateX(${props.start}px)`,
        }),
      }),
      on: { click: (_event, { api, props }) => api.show(props.index) },
    }),
    scene: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "aria-disabled":
          sceneOf(state.current) ===
          (key === "previous" ? 0 : scenes.length - 1)
            ? "true"
            : undefined,
      }),
      press: ({ api, key }) => api.scene(key === "previous" ? -1 : 1),
    }),
  }),
})

const parts = createParts(filmstrip, {
  root: "div",
  strip: "div",
  reel: "div",
  frame: "div",
  scene: "button",
})

const Filmstrip = parts.Root

const FilmstripStrip = parts.Strip

const FilmstripReel = parts.Reel

const FilmstripFrame = parts.Frame

const FilmstripScene = parts.Scene

function Example() {
  return (
    <Filmstrip>
      {({ items, current }) => (
        <>
          <div data-slot="filmstrip-viewer">
            <div
              data-slot="filmstrip-picture"
              role="img"
              aria-label={`Frame at ${timecode(current)}, ${scenes[sceneOf(current)].name}`}
              style={look(current)}
            >
              <span data-slot="filmstrip-timecode">{timecode(current)}</span>
            </div>
          </div>
          <div data-slot="filmstrip-bar">
            <FilmstripScene
              value="previous"
              aria-label="Previous scene"
              render={<Button data-size="sm" data-variant="ghost" />}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </FilmstripScene>
            <span data-slot="filmstrip-title">
              {scenes[sceneOf(current)].name}
              <span data-slot="hint">
                Scene {sceneOf(current) + 1} of {scenes.length}
              </span>
            </span>
            <FilmstripScene
              value="next"
              aria-label="Next scene"
              render={<Button data-size="sm" data-variant="ghost" />}
            >
              <ChevronRightIcon aria-hidden="true" />
            </FilmstripScene>
          </div>
          <FilmstripStrip aria-label="Frames">
            <FilmstripReel>
              {items.map((item) => (
                <FilmstripFrame
                  key={item.key}
                  value={item.key}
                  index={item.index}
                  start={item.start}
                >
                  <span
                    data-slot="filmstrip-picture"
                    aria-hidden="true"
                    style={look(item.index)}
                  />
                  {timecode(item.index)}
                </FilmstripFrame>
              ))}
            </FilmstripReel>
          </FilmstripStrip>
        </>
      )}
    </Filmstrip>
  )
}

export {
  Example,
  filmstrip,
  Filmstrip,
  FilmstripFrame,
  FilmstripReel,
  FilmstripScene,
  FilmstripStrip,
  type FilmstripState,
}
