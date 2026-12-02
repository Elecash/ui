import * as React from "react"
import {
  announce,
  byCell,
  byCellRange,
  createCellRange,
  createGridFocus,
  css,
  definePrimitive,
  selects,
  type CellRange,
  type GridCell,
} from "@ui-sdk/core"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"
import { EraserIcon } from "lucide-react"

const palette: Record<string, { name: string; color: string }> = {
  s: { name: "Sky", color: "#7cc4f8" },
  y: { name: "Sun", color: "#f5c542" },
  c: { name: "Coral", color: "#f0766a" },
  l: { name: "Leaf", color: "#8fd694" },
  w: { name: "Wood", color: "#c89b6d" },
  f: { name: "Foam", color: "#f4f1ea" },
}

const art = [
  "................",
  "............yy..",
  "......w.....yy..",
  ".....fw.........",
  "....ffw.........",
  "...fffw......l..",
  "..cccccccc..lll.",
  "ssscccccccssssss",
  "ssssssssssssssss",
]

type SpriteState = {
  active: GridCell | null
  range: CellRange | null
  pixels: string[][]
}

const sprite = definePrimitive({
  name: "sprite",
  state: (): SpriteState => ({
    active: { row: 1, col: 12 },
    range: { anchor: { row: 1, col: 12 }, end: { row: 2, col: 13 } },
    pixels: art.map((row) => [...row]),
  }),
  api: (context) => {
    const { store } = context
    const grid = createGridFocus<SpriteState>(context, {
      key: "active",
      rows: () => art.length,
      cols: () => art[0].length,
    })
    const range = createCellRange<SpriteState>(context, {
      key: "range",
      grid,
      rows: () => art.length,
      cols: () => art[0].length,
    })
    const fill = (pixel: string) => {
      const state = store.get()
      store.set({
        pixels: state.pixels.map((row, r) =>
          row.map((old, c) =>
            range.contains(state, { row: r, col: c }) ? pixel : old
          )
        ),
      })
      announce(
        palette[pixel] ? `Filled with ${palette[pixel].name}.` : "Erased."
      )
    }
    return {
      grid,
      range,
      fill,
      keydown(event: KeyboardEvent) {
        if (range.keydown(event) || event.ctrlKey || event.metaKey) {
          return
        }
        const pixel =
          event.key === "Backspace" || event.key === "Delete"
            ? "."
            : Object.keys(palette)[Number(event.key) - 1]
        if (pixel) {
          event.preventDefault()
          fill(pixel)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    swatch: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => ({
        type: "button",
        "aria-label": palette[key] ? `Fill with ${palette[key].name}` : "Erase",
        "aria-keyshortcuts": palette[key]
          ? String(Object.keys(palette).indexOf(key) + 1)
          : "Delete",
        style: css({ "--pixel": palette[key]?.color }),
      }),
      press: ({ api, key }) => api.fill(key),
    }),
    canvas: slot({
      attrs: () => ({
        role: "grid",
        style: "user-select:none;touch-action:none",
      }),
    }),
    pixel: slot<{ id: string; row: number; col: number }>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell, range: byCellRange }),
      attrs: (state, { props, api }) => {
        const color = palette[state.pixels[props.row][props.col]]
        return {
          role: "gridcell",
          tabindex: api.grid.tabIndex(state, props),
          "aria-label": color?.name ?? "Empty",
          "data-active": api.grid.isActive(state, props) ? "" : undefined,
          style: css({ "--pixel": color?.color }),
          ...api.range.cellAttrs(state, props),
        }
      },
      on: {
        keydown: (event, { api }) => api.keydown(event),
        pointerdown: (event, { api, props }) =>
          api.range.pointerdown(event, props),
      },
      bind: (el, { api, props }) => api.range.bind(el, props),
    }),
  }),
})

const parts = createParts(sprite, {
  root: "div",
  swatch: "button",
  canvas: "div",
})

const Sprite = parts.Root

const SpriteSwatch = parts.Swatch

const SpriteCanvas = parts.Canvas

function SpritePixel({
  row,
  col,
  ...props
}: { row: number; col: number } & PartProps<"div">) {
  return usePart(
    sprite,
    "pixel",
    { id: `${row}:${col}`, row, col },
    props,
    "div"
  )
}

function Example() {
  return (
    <Sprite>
      <div
        role="group"
        aria-label="Fill the selection"
        data-slot="sprite-palette"
      >
        {Object.keys(palette).map((key) => (
          <SpriteSwatch key={key} value={key} />
        ))}
        <SpriteSwatch value=".">
          <EraserIcon aria-hidden="true" />
        </SpriteSwatch>
      </div>
      <SpriteCanvas aria-label="Pixel art">
        {art.map((cells, row) => (
          <div key={row} role="row" data-slot="sprite-row">
            {[...cells].map((_, col) => (
              <SpritePixel key={col} row={row} col={col} />
            ))}
          </div>
        ))}
      </SpriteCanvas>
    </Sprite>
  )
}

export { Example }
