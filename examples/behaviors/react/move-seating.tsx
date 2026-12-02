import * as React from "react"
import {
  createChange,
  createMove,
  createRovingFocus,
  css,
  definePrimitive,
  live,
  spatialMove,
  type MoveDraft,
  type MovePoint,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const tables: Record<string, { name: string; seats: number; at: MovePoint }> = {
  stage: { name: "Stage", seats: 0, at: { x: -64, y: 0 } },
  one: { name: "Table 1", seats: 6, at: { x: -112, y: 80 } },
  two: { name: "Table 2", seats: 6, at: { x: -32, y: 80 } },
  three: { name: "Table 3", seats: 8, at: { x: 48, y: 80 } },
  four: { name: "Table 4", seats: 4, at: { x: -80, y: 176 } },
  five: { name: "Table 5", seats: 4, at: { x: 16, y: 176 } },
}

const start = Object.fromEntries(
  Object.entries(tables).map(([key, table]) => [key, table.at])
)

type RoomState = {
  positions: Record<string, MovePoint>
  focused: string | null
  moving: MoveDraft | null
}

const room = definePrimitive({
  name: "seating",
  state: (): RoomState => ({ positions: start, focused: null, moving: null }),
  live: ["moving"],
  api: (context) => {
    const change = createChange(context)
    return {
      roving: createRovingFocus<RoomState, { value: string }>(context, {
        slot: "table",
        key: "focused",
        move: spatialMove(),
      }),
      move: createMove<RoomState>(context, {
        key: "positions",
        draft: "moving",
        set: (value, details) => change("positions", value, details),
        step: () => 16,
        bounds: () => {
          const floor = context.element("floor")!
          const half = Math.floor(floor.clientWidth / 32) * 16
          return {
            minX: -half,
            minY: 48,
            maxX: half - 64,
            maxY: floor.clientHeight - 64,
          }
        },
        disabled: (key) => key === "stage",
        label: (key) => tables[key].name,
        message: ({ label, at }) => {
          const across = at.x / 16
          const side = across < 0 ? "left" : "right"
          return `${label} is ${Math.abs(across)} squares ${side} of center and ${at.y / 16} back.`
        },
      }),
      reset: () => change("positions", start, { reason: "imperative" }),
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "group" }) }),
    floor: slot({ attrs: () => ({ style: "position:relative" }) }),
    table: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const at = state.positions[part.key]
        const { name, seats } = tables[part.key]
        return {
          role: "group",
          "aria-label": seats ? `${name}, ${seats} seats` : name,
          "aria-disabled": part.key === "stage" ? "true" : undefined,
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            position: "absolute",
            left: `calc(50% + ${at.x}px)`,
            top: `${at.y}px`,
            "touch-action": "none",
          }),
        }
      },
      live: live<RoomState, any, { value: string }>((state, { api, key }) => ({
        "data-dragging": api.move.dragging(state, key) ? "" : undefined,
        style: api.move.style(state, key),
      })),
      on: {
        keydown: (event, { el, api, key }) =>
          api.move.keydown(event, key) || api.roving.keydown(event, el!),
        pointerdown: (event, { el, api, key }) =>
          api.move.pointerdown(event, key, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    reset: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.reset(),
    }),
  }),
})

const parts = createParts(room, {
  root: "div",
  floor: "div",
  table: "div",
  reset: "button",
})

const Room = parts.Root

const RoomFloor = parts.Floor

const RoomTable = parts.Table

const RoomReset = parts.Reset

function Example() {
  return (
    <Room aria-label="Seating chart">
      <div data-slot="controls">
        <RoomReset data-size="sm">Reset Layout</RoomReset>
      </div>
      <RoomFloor>
        {Object.entries(tables).map(([key, table]) => (
          <RoomTable key={key} value={key}>
            {key === "stage" ? table.name : table.name.replace("Table ", "")}
            {table.seats > 0 && (
              <span data-slot="hint">{table.seats} seats</span>
            )}
          </RoomTable>
        ))}
      </RoomFloor>
    </Room>
  )
}

export { Example }
