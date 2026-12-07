import * as React from "react"
import {
  createChange,
  createLasso,
  createMove,
  createRovingFocus,
  createSelection,
  css,
  definePrimitive,
  live,
  spatialMove,
  type LassoDraft,
  type MoveDraft,
  type MovePoint,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const palette: Record<string, string> = {
  Yellow: "#f2c230",
  Blue: "#62b0f0",
  Pink: "#f08fb0",
  Green: "#7fcf8a",
  Violet: "#a996f2",
}

const circle = "M50 0a50 50 0 1 0 0 100a50 50 0 1 0 0-100z"
const triangle = "M50 0 100 100H0z"
const diamond = "M50 0 100 50 50 100 0 50z"
const rectangle = "M0 0h100v100H0z"

const shapes: Record<
  string,
  {
    name: string
    path: string
    fill: string
    at: MovePoint
    width: number
    height: number
  }
> = {
  sun: {
    name: "Sun",
    path: circle,
    fill: "Yellow",
    at: { x: 28, y: 64 },
    width: 56,
    height: 56,
  },
  peak: {
    name: "Peak",
    path: triangle,
    fill: "Blue",
    at: { x: -92, y: 100 },
    width: 120,
    height: 96,
  },
  hill: {
    name: "Hill",
    path: triangle,
    fill: "Violet",
    at: { x: -4, y: 132 },
    width: 96,
    height: 64,
  },
  ground: {
    name: "Ground",
    path: rectangle,
    fill: "Green",
    at: { x: -104, y: 196 },
    width: 208,
    height: 56,
  },
  kite: {
    name: "Kite",
    path: diamond,
    fill: "Pink",
    at: { x: -72, y: 56 },
    width: 32,
    height: 40,
  },
}

type CanvasState = {
  positions: Record<string, MovePoint>
  fills: Record<string, string>
  selected: string[]
  focused: string | null
  moving: MoveDraft | null
  lasso: LassoDraft | null
}

const canvas = definePrimitive({
  name: "artboard",
  state: (): CanvasState => ({
    positions: Object.fromEntries(
      Object.entries(shapes).map(([key, shape]) => [key, shape.at])
    ),
    fills: Object.fromEntries(
      Object.entries(shapes).map(([key, shape]) => [key, shape.fill])
    ),
    selected: ["sun", "kite"],
    focused: null,
    moving: null,
    lasso: null,
  }),
  live: ["moving", "lasso"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<CanvasState, { value: string }>(context, {
      slot: "shape",
      key: "focused",
      move: spatialMove(),
    })
    const selection = createSelection(context, {
      key: "selected",
      set: (value, details) => change("selected", value, details),
      order: () => Object.keys(shapes),
      multiple: () => true,
    })
    const group = (key: string) =>
      store.get().selected.includes(key) ? store.get().selected : [key]
    return {
      roving,
      lasso: createLasso<CanvasState>(context, {
        slot: "shape",
        draft: "lasso",
        selected: () => store.get().selected,
        set: (keys, details) => change("selected", keys, details),
        message: (count) =>
          `${count} ${count === 1 ? "shape" : "shapes"} selected`,
      }),
      move: createMove<CanvasState>(context, {
        key: "positions",
        draft: "moving",
        set: (value, details) => change("positions", value, details),
        group,
        step: () => 4,
        bounds: (key) => {
          const { positions } = store.get()
          const surface = context.element("canvas")!
          const half = Math.floor(surface.clientWidth / 8) * 4
          const at = positions[key]
          const boxes = group(key).map((other) => ({
            ...positions[other],
            ...shapes[other],
          }))
          return {
            minX: at.x - Math.min(...boxes.map((box) => box.x)) - half,
            minY: at.y - Math.min(...boxes.map((box) => box.y)),
            maxX:
              at.x - Math.max(...boxes.map((box) => box.x + box.width)) + half,
            maxY:
              at.y -
              Math.max(...boxes.map((box) => box.y + box.height)) +
              surface.clientHeight,
          }
        },
        label: (key) => shapes[key].name,
        message: ({ keys, label }) =>
          keys.length > 1 ? `Moved ${keys.length} shapes.` : `Moved ${label}.`,
      }),
      press(event: PointerEvent, key: string) {
        const details = { reason: "item-press", event }
        if (event.shiftKey || event.metaKey || event.ctrlKey) {
          selection.toggle(key, details)
        } else if (!selection.isSelected(key)) {
          selection.choose(key, details)
        }
      },
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if ((event.metaKey || event.ctrlKey) && event.key === "a") {
          event.preventDefault()
          selection.toggleAll({ reason: "list-navigation", event })
        } else if (event.key === " ") {
          event.preventDefault()
          selection.toggle(key, { reason: "item-press", event })
        } else if (event.key === "Escape") {
          change("selected", [], { reason: "escape-key", event })
        } else {
          roving.keydown(event, el)
        }
      },
      clear: (event: Event) =>
        change("selected", [], { reason: "outside-press", event }),
      paint(fill: string) {
        const { fills, selected } = store.get()
        store.set({
          fills: {
            ...fills,
            ...Object.fromEntries(selected.map((key) => [key, fill])),
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "group" }) }),
    canvas: slot({
      attrs: () => ({
        role: "listbox",
        "aria-multiselectable": "true",
        style: "position:relative;touch-action:none;user-select:none",
      }),
      live: live<CanvasState, any, object>((state) => ({
        "data-drawing": state.lasso ? "" : undefined,
      })),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) {
            api.lasso.pointerdown(event, el!)
          }
        },
        click: (event, { el, api }) => {
          if (event.target === el && !event.shiftKey) {
            api.clear(event)
          }
        },
      },
    }),
    shape: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const at = state.positions[part.key]
        const { name, width, height } = shapes[part.key]
        const fill = state.fills[part.key]
        return {
          role: "option",
          "aria-label": `${name}, ${fill.toLowerCase()}`,
          "aria-selected": String(state.selected.includes(part.key)),
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            position: "absolute",
            left: `calc(50% + ${at.x}px)`,
            top: `${at.y}px`,
            width: `${width}px`,
            height: `${height}px`,
            "--fill": palette[fill],
            "touch-action": "none",
          }),
        }
      },
      live: live<CanvasState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-dragging": api.move.dragging(state, key) ? "" : undefined,
          "data-lassoed": api.lasso.touches(state, key) ? "" : undefined,
          style: api.move.style(state, key),
        })
      ),
      on: {
        keydown: (event, { el, api, key }) =>
          api.move.keydown(event, key) || api.keydown(event, el!, key),
        pointerdown: (event, { el, api, key }) => {
          api.press(event, key)
          api.move.pointerdown(event, key, el!)
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    lasso: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live<CanvasState, any, object>((state, { api }) => ({
        style: api.lasso.style(state),
      })),
    }),
    fill: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "aria-label": key,
        "aria-disabled": state.selected.length ? undefined : "true",
        style: css({ "--fill": palette[key] }),
      }),
      press: ({ api, key }) => api.paint(key),
    }),
  }),
})

const parts = createParts(canvas, {
  root: "div",
  canvas: "div",
  shape: "div",
  lasso: "div",
  fill: "button",
})

const Artboard = parts.Root

const ArtboardCanvas = parts.Canvas

const ArtboardShape = parts.Shape

const ArtboardLasso = parts.Lasso

const ArtboardFill = parts.Fill

function Example() {
  return (
    <Artboard aria-label="Poster editor">
      <div data-slot="controls" role="group" aria-label="Fill">
        <span data-slot="hint">Fill</span>
        {Object.keys(palette).map((fill) => (
          <ArtboardFill key={fill} value={fill} />
        ))}
      </div>
      <ArtboardCanvas aria-label="Shapes">
        <div data-slot="artboard-page" aria-hidden="true">
          <span data-slot="hint">Poster</span>
        </div>
        {Object.entries(shapes).map(([key, shape]) => (
          <ArtboardShape key={key} value={key}>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d={shape.path} />
            </svg>
          </ArtboardShape>
        ))}
        <ArtboardLasso />
      </ArtboardCanvas>
    </Artboard>
  )
}

export { Example }
