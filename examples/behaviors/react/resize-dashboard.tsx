import * as React from "react"
import {
  createChange,
  createResize,
  definePrimitive,
  live,
  type ResizeBox,
  type ResizeDraft,
} from "@ui-sdk/core"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const widgets: Record<
  string,
  { title: string; value: string; box: ResizeBox }
> = {
  revenue: {
    title: "Revenue",
    value: "$48,200",
    box: { x: -128, y: 48, width: 144, height: 96 },
  },
  visitors: {
    title: "Visitors",
    value: "12,840",
    box: { x: 32, y: 48, width: 96, height: 96 },
  },
  orders: {
    title: "Open orders",
    value: "37",
    box: { x: -128, y: 160, width: 256, height: 96 },
  },
}

type DashboardState = {
  boxes: Record<string, ResizeBox>
  draft: ResizeDraft | null
}

const dashboard = definePrimitive({
  name: "dashboard",
  state: (): DashboardState => ({
    boxes: Object.fromEntries(
      Object.entries(widgets).map(([key, widget]) => [key, widget.box])
    ),
    draft: null,
  }),
  live: ["draft"],
  api: (context) => {
    const change = createChange(context)
    return {
      resize: createResize<DashboardState>(context, {
        boxes: (state) => state.boxes,
        draft: "draft",
        set: (value, details) => change("boxes", value, details),
        step: () => 16,
        min: () => ({ width: 96, height: 64 }),
        bounds: () => {
          const board = context.element("root")!
          const half = Math.floor(board.clientWidth / 32) * 16
          return {
            left: -half,
            top: 0,
            right: half,
            bottom: board.clientHeight,
          }
        },
        label: (key) => widgets[key].title,
        message: ({ label, handle, box }) =>
          handle === "move"
            ? `${label} moved.`
            : `${label} is ${box.width / 16} by ${box.height / 16} squares.`,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ style: "position:relative" }) }),
    widget: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        role: "group",
        "aria-label": widgets[key].title,
        style: `${api.resize.boxStyle(state, key)};touch-action:none`,
      }),
      live: live<DashboardState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-resizing": api.resize.dragging(state, key),
          style: api.resize.style(state, key),
        })
      ),
      on: {
        pointerdown: (event, { el, api, key }) =>
          api.resize.pointerdown(event, key, "move", el!),
      },
    }),
    grip: slot<{ id: string; widget: string }>({
      props: { widget: "string" },
      attrs: (_state, { api }) => api.resize.handleAttrs("se"),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, props.widget, "se", el!),
        keydown: (event, { api, props }) =>
          api.resize.keydown(event, props.widget, "se"),
      },
    }),
  }),
})

const parts = createParts(dashboard, { root: "div", widget: "div" })

const Dashboard = parts.Root

const DashboardWidget = parts.Widget

function DashboardGrip({
  widget,
  ...props
}: { widget: string } & PartProps<"button">) {
  return usePart(
    dashboard,
    "grip",
    { id: `${widget}-grip`, widget },
    { type: "button", ...props },
    "button"
  )
}

function Example() {
  return (
    <Dashboard aria-label="Dashboard">
      {Object.entries(widgets).map(([key, widget]) => (
        <DashboardWidget key={key} value={key}>
          <span data-slot="hint">{widget.title}</span>
          <strong>{widget.value}</strong>
          <DashboardGrip widget={key} aria-label={`Resize ${widget.title}`} />
        </DashboardWidget>
      ))}
    </Dashboard>
  )
}

export { Example }
