import * as React from "react"
import {
  createChange,
  createResize,
  definePrimitive,
  live,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
} from "@ui-sdk/core"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"
import { ImageIcon } from "lucide-react"

const layers: Record<string, { name: string; box: ResizeBox }> = {
  title: { name: "Title", box: { x: 32, y: 32, width: 240, height: 64 } },
  photo: { name: "Photo", box: { x: 272, y: 112, width: 176, height: 132 } },
}

const corners: Partial<Record<ResizeHandle, string>> = {
  nw: "top left",
  ne: "top right",
  se: "bottom right",
  sw: "bottom left",
}

const sides: Partial<Record<ResizeHandle, string>> = {
  n: "top",
  e: "right",
  s: "bottom",
  w: "left",
}

type SlideState = {
  boxes: Record<string, ResizeBox>
  selected: string | null
  draft: ResizeDraft | null
}

const slide = definePrimitive({
  name: "slide",
  state: (): SlideState => ({
    boxes: Object.fromEntries(
      Object.entries(layers).map(([key, layer]) => [key, layer.box])
    ),
    selected: "photo",
    draft: null,
  }),
  live: ["draft"],
  api: (context) => {
    const change = createChange(context)
    return {
      resize: createResize<SlideState>(context, {
        boxes: (state) => state.boxes,
        draft: "draft",
        set: (value, details) => change("boxes", value, details),
        aspect: (key) => (key === "photo" ? 4 / 3 : undefined),
        min: (key) =>
          key === "photo"
            ? { width: 64, height: 48 }
            : { width: 96, height: 32 },
        bounds: () => ({ left: 0, top: 0, right: 480, bottom: 270 }),
        scale: () => {
          const el = context.element("root")!
          return el.getBoundingClientRect().width / el.offsetWidth
        },
        label: (key) => layers[key].name,
      }),
      select: (key: string | null) => context.store.set({ selected: key }),
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: () => ({ style: "position:relative" }),
      on: {
        pointerdown: (event, { el, api }) =>
          event.target === el && api.select(null),
      },
    }),
    layer: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        role: "group",
        "aria-label": layers[key].name,
        "data-selected": state.selected === key ? "" : undefined,
        tabindex: "0",
        style: `${api.resize.boxStyle(state, key)};touch-action:none`,
      }),
      live: live<SlideState, any, { value: string }>((state, { api, key }) => ({
        style: api.resize.style(state, key),
      })),
      on: {
        focus: (_event, { api, key }) => api.select(key),
        keydown: (event, { el, api, key }) =>
          event.target === el && api.resize.keydown(event, key, "move"),
        pointerdown: (event, { el, api, key }) => {
          api.select(key)
          api.resize.pointerdown(event, key, "move", el!)
        },
      },
    }),
    handle: slot<{ id: string; layer: string; handle: ResizeHandle }>({
      props: { layer: "string", handle: "string" },
      attrs: (_state, { props, api }) => api.resize.handleAttrs(props.handle),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, props.layer, props.handle, el!),
        keydown: (event, { api, props }) =>
          api.resize.keydown(event, props.layer, props.handle),
      },
    }),
  }),
})

const parts = createParts(slide, { root: "div", layer: "div" })

const Slide = parts.Root

const SlideLayer = parts.Layer

function SlideHandle({
  layer,
  handle,
  ...props
}: { layer: string; handle: ResizeHandle } & PartProps<"button">) {
  return usePart(
    slide,
    "handle",
    { id: `${layer}-${handle}`, layer, handle },
    { type: "button", ...props },
    "button"
  )
}

function Handles({
  layer,
  names,
}: {
  layer: string
  names: Partial<Record<ResizeHandle, string>>
}) {
  return (Object.keys(names) as ResizeHandle[]).map((handle) => (
    <SlideHandle
      key={handle}
      layer={layer}
      handle={handle}
      aria-label={`Resize ${layers[layer].name} from the ${names[handle]}`}
    />
  ))
}

function Example() {
  return (
    <div data-slot="slide-frame">
      <Slide aria-label="Slide">
        <SlideLayer value="title">
          Quarterly review
          <Handles layer="title" names={{ ...corners, ...sides }} />
        </SlideLayer>
        <SlideLayer value="photo">
          <ImageIcon aria-hidden="true" />
          <Handles layer="photo" names={corners} />
        </SlideLayer>
      </Slide>
    </div>
  )
}

export { Example }
