import * as React from "react"
import {
  createChange,
  createResize,
  definePrimitive,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
} from "@ui-sdk/core"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const handles: Partial<Record<ResizeHandle, string>> = {
  nw: "top left",
  n: "top",
  ne: "top right",
  e: "right",
  se: "bottom right",
  s: "bottom",
  sw: "bottom left",
  w: "left",
}

type CaptureState = {
  region: ResizeBox
  draft: ResizeDraft | null
}

const capture = definePrimitive({
  name: "capture",
  state: (): CaptureState => ({
    region: { x: -80, y: 72, width: 160, height: 96 },
    draft: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      resize: createResize<CaptureState>(context, {
        boxes: (state) => ({ region: state.region }),
        draft: "draft",
        set: (value, details) => change("region", value.region, details),
        min: () => ({ width: 48, height: 32 }),
        bounds: () => {
          const page = context.element("root")!
          const half = Math.floor(page.clientWidth / 2)
          return { left: -half, top: 0, right: half, bottom: page.clientHeight }
        },
        label: () => "Capture area",
        message: ({ box }) =>
          `Capture area is ${box.width} by ${box.height} pixels.`,
      }),
    }
  },
  slots: (slot) => ({
    root: slot<object, { region: ResizeBox }>({
      attrs: () => ({ style: "position:relative;overflow:hidden" }),
      state: (state, { api }) => ({
        region: api.resize.box(state, "region") ?? state.region,
      }),
    }),
    region: slot({
      attrs: (state, { api }) => ({
        role: "group",
        "aria-label": "Capture area",
        style: `${api.resize.boxStyle(state, "region")};${api.resize.style(state, "region") ?? ""};touch-action:none`,
      }),
      on: {
        pointerdown: (event, { el, api }) =>
          api.resize.pointerdown(event, "region", "move", el!),
      },
    }),
    handle: slot<{ id: string; handle: ResizeHandle }>({
      props: { handle: "string" },
      attrs: (_state, { props, api }) => api.resize.handleAttrs(props.handle),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, "region", props.handle, el!),
        keydown: (event, { api, props }) =>
          api.resize.keydown(event, "region", props.handle),
      },
    }),
  }),
})

const parts = createParts(capture, { root: "div", region: "div" })

const Capture = parts.Root

const CaptureRegion = parts.Region

function CaptureHandle({
  handle,
  ...props
}: { handle: ResizeHandle } & PartProps<"button">) {
  return usePart(
    capture,
    "handle",
    { id: handle, handle },
    { type: "button", ...props },
    "button"
  )
}

function Example() {
  return (
    <Capture aria-label="Screenshot">
      {({ region }) => (
        <CaptureRegion>
          <span data-slot="badge">
            {region.width} × {region.height}
          </span>
          {(Object.keys(handles) as ResizeHandle[]).map((name) => (
            <CaptureHandle
              key={name}
              handle={name}
              aria-label={`Resize from the ${handles[name]}`}
            />
          ))}
        </CaptureRegion>
      )}
    </Capture>
  )
}

export { Example }
