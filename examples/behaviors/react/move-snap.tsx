import * as React from "react"
import {
  createChange,
  createMove,
  createRovingFocus,
  css,
  definePrimitive,
  live,
  spatialMove,
  type ChangeDetails,
  type MoveDraft,
  type MovePoint,
  type MoveReason,
  type SnapGuide,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { useLog } from "../../shared/react/log"

type Edges = { left: number; top: number; right: number; bottom: number }

type WidgetsState = {
  positions: Record<string, MovePoint>
  focused: string | null
  moving: MoveDraft | null
}

type WidgetsOptions = {
  defaultPositions: Record<string, MovePoint>
  onPositionsChange?: (
    positions: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>
  ) => void
}

const stage = { width: 272, height: 176 }

const sizes: Record<string, { width: number; height: number }> = {
  Revenue: { width: 104, height: 56 },
  Orders: { width: 80, height: 56 },
  Visitors: { width: 104, height: 40 },
}

const reach = 6

const edgesOf = (key: string, at: MovePoint): Edges => ({
  left: at.x,
  top: at.y,
  right: at.x + sizes[key].width,
  bottom: at.y + sizes[key].height,
})

function nearest(box: Edges, others: Edges[], axis: "x" | "y") {
  const lines = (edges: Edges) =>
    axis === "x"
      ? [edges.left, (edges.left + edges.right) / 2, edges.right]
      : [edges.top, (edges.top + edges.bottom) / 2, edges.bottom]
  let best: { shift: number; at: number; other: Edges } | undefined
  for (const other of others) {
    for (const mine of lines(box)) {
      for (const theirs of lines(other)) {
        const shift = theirs - mine
        if (
          Math.abs(shift) <= reach &&
          (!best || Math.abs(shift) < Math.abs(best.shift))
        ) {
          best = { shift, at: theirs, other }
        }
      }
    }
  }
  return best
}

const widgets = definePrimitive({
  name: "widgets",
  options: { defaultPositions: "value", onPositionsChange: "callback" },
  state: (options: WidgetsOptions): WidgetsState => ({
    positions: options.defaultPositions,
    focused: null,
    moving: null,
  }),
  live: ["moving"],
  api: (context) => {
    const change = createChange(context)
    return {
      roving: createRovingFocus<WidgetsState, { value: string }>(context, {
        slot: "widget",
        key: "focused",
        move: spatialMove(),
      }),
      move: createMove<WidgetsState>(context, {
        key: "positions",
        draft: "moving",
        set: (value, details) => change("positions", value, details),
        bounds: (key) => ({
          minX: 0,
          minY: 0,
          maxX: stage.width - sizes[key].width,
          maxY: stage.height - sizes[key].height,
        }),
        snap: ({ dx, dy }, { keys, event }) => {
          if (event.altKey) {
            return { dx, dy }
          }
          const { positions } = context.store.get()
          const [key] = keys
          const box = edgesOf(key, {
            x: positions[key].x + dx,
            y: positions[key].y + dy,
          })
          const others = Object.keys(positions)
            .filter((other) => other !== key)
            .map((other) => edgesOf(other, positions[other]))
          const x = nearest(box, others, "x")
          const y = nearest(box, others, "y")
          const guides: SnapGuide[] = []
          if (x) {
            guides.push({
              x1: x.at,
              x2: x.at,
              y1: Math.min(box.top, x.other.top),
              y2: Math.max(box.bottom, x.other.bottom),
            })
          }
          if (y) {
            guides.push({
              y1: y.at,
              y2: y.at,
              x1: Math.min(box.left, y.other.left),
              x2: Math.max(box.right, y.other.right),
            })
          }
          return {
            dx: dx + (x?.shift ?? 0),
            dy: dy + (y?.shift ?? 0),
            guides,
          }
        },
      }),
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: () => ({ role: "group", style: "position:relative" }),
    }),
    widget: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const at = state.positions[part.key]
        return {
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            position: "absolute",
            left: `${at.x}px`,
            top: `${at.y}px`,
            width: `${sizes[part.key].width}px`,
            height: `${sizes[part.key].height}px`,
            "touch-action": "none",
          }),
        }
      },
      live: live<WidgetsState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-dragging": api.move.dragging(state, key) ? "" : undefined,
          style: api.move.style(state, key),
        })
      ),
      on: {
        keydown: (event, { el, api, key }) =>
          api.move.keydown(event, key) || api.roving.keydown(event, el!),
        pointerdown: (event, { el, api, key }) =>
          api.move.pointerdown(event, key, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    guide: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ "aria-hidden": "true" }),
      live: live<WidgetsState, any, { value: string }>((state, { key }) => {
        const guide = state.moving?.guides?.find((line) =>
          key === "x" ? line.x1 === line.x2 : line.y1 === line.y2
        )
        return {
          hidden: guide ? undefined : "",
          style:
            guide &&
            css({
              left: `${guide.x1}px`,
              top: `${guide.y1}px`,
              width: `${guide.x2 - guide.x1}px`,
              height: `${guide.y2 - guide.y1}px`,
            }),
        }
      }),
    }),
  }),
})

const parts = createParts(widgets, {
  root: "div",
  widget: "div",
  guide: "div",
})

const Widgets = parts.Root

const WidgetsItem = parts.Widget

const WidgetsGuide = parts.Guide

const numbers: Record<string, string> = {
  Revenue: "$48.2k",
  Orders: "312",
  Visitors: "9,104",
}

function Example() {
  const log = useLog()
  const [positions, setPositions] = React.useState<Record<string, MovePoint>>({
    Revenue: { x: 16, y: 16 },
    Orders: { x: 168, y: 28 },
    Visitors: { x: 60, y: 112 },
  })
  return (
    <Widgets
      aria-label="Dashboard"
      defaultPositions={positions}
      onPositionsChange={(next, details) => {
        for (const [widget, at] of Object.entries(next)) {
          const was = positions[widget]
          if (was.x !== at.x || was.y !== at.y) {
            log(`${widget} moved to ${at.x}, ${at.y} (${details.reason})`)
          }
        }
        setPositions(next)
      }}
    >
      {Object.keys(sizes).map((widget) => (
        <WidgetsItem key={widget} value={widget} aria-label={widget}>
          <span data-slot="hint">{widget}</span>
          {numbers[widget]}
        </WidgetsItem>
      ))}
      <WidgetsGuide value="x" />
      <WidgetsGuide value="y" />
    </Widgets>
  )
}

export { Example }
