import * as React from "react"
import { ZoomInIcon, ZoomOutIcon } from "lucide-react"
import {
  createViewport,
  css,
  definePrimitive,
  live,
  type Viewport,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

type ViewerState = { viewport: Viewport }

const viewer = definePrimitive({
  name: "viewer",
  state: (): ViewerState => ({ viewport: { x: 0, y: 0, zoom: 1 } }),
  live: ["viewport"],
  api: (context) => {
    const viewport = createViewport<ViewerState>(context, {
      key: "viewport",
      surface: () => context.element("frame"),
      minZoom: () => 1,
      maxZoom: () => 6,
      set: ({ x, y, zoom }) => {
        const frame = context.element("frame")!
        context.store.set({
          viewport: {
            x: Math.min(0, Math.max(frame.clientWidth * (1 - zoom), x)),
            y: Math.min(0, Math.max(frame.clientHeight * (1 - zoom), y)),
            zoom,
          },
        })
        return true
      },
      message: (zoom) => `Photo at ${Math.round(zoom * 100)} percent`,
    })
    return {
      viewport,
      act(action: string) {
        if (action === "in") {
          viewport.zoomBy(1.5)
        } else if (action === "out") {
          viewport.zoomBy(1 / 1.5)
        } else if (action === "reset") {
          viewport.setViewport({ x: 0, y: 0, zoom: 1 })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    frame: slot({
      attrs: () => ({
        tabindex: "0",
        style: css({
          position: "relative",
          overflow: "clip",
          "touch-action": "none",
        }),
      }),
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { api }) => api.viewport.pointerdown(event),
        keydown: (event, { api }) => api.viewport.keydown(event),
        dblclick: (event, { api }) => {
          const { zoom } = api.viewport.get()
          if (zoom >= 6) {
            api.viewport.setViewport({ x: 0, y: 0, zoom: 1 })
          } else {
            api.viewport.zoomBy(2, { x: event.clientX, y: event.clientY })
          }
        },
      },
    }),
    world: slot({
      attrs: () => ({
        style: css({
          position: "absolute",
          left: "0",
          top: "0",
          width: "100%",
        }),
      }),
      live: live<ViewerState, any, object>((state, { api }) => ({
        style: api.viewport.style(state),
      })),
    }),
    zoom: slot({
      live: live<ViewerState, any, object>((state) => ({
        "data-zoom": `${Math.round(state.viewport.zoom * 100)}%`,
      })),
    }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.act(key),
    }),
  }),
})

const parts = createParts(viewer, {
  root: "div",
  frame: "div",
  world: "div",
  zoom: "span",
  action: "button",
})

const Viewer = parts.Root

const ViewerFrame = parts.Frame

const ViewerWorld = parts.World

const ViewerZoom = parts.Zoom

const ViewerAction = parts.Action

function Photo() {
  return (
    <svg
      role="img"
      aria-label="A lake below two mountains at sunrise"
      viewBox="0 0 272 184"
    >
      <rect width="272" height="184" fill="#f6d9b8" />
      <circle cx="196" cy="62" r="20" fill="#f9f1dc" />
      <path d="M0 120L70 44l52 60 36-34 114 66v48H0z" fill="#8a9bb0" />
      <path d="M70 44l14 16-10 4-8-6-8 8z" fill="#f4f6f8" />
      <path d="M0 132l58-26 60 22 56-18 98 26v48H0z" fill="#5d7388" />
      <rect y="140" width="272" height="44" fill="#9cc3d6" />
      <path d="M0 140h272v4H0z" fill="#86b2c8" />
      <path d="M120 158h14l-3 4h-8z" fill="#7a3b2e" />
      <path d="M127 158v-9l5 7z" fill="#fff" />
      <rect x="229.5" y="126" width="1" height="8" fill="#3d3d3d" />
      <rect x="220" y="122" width="20" height="6" fill="#fff" />
      <text x="221.5" y="126.4" fontSize="3.2" fill="#3d3d3d">
        Lake Aster
      </text>
    </svg>
  )
}

function Example() {
  return (
    <Viewer>
      <ViewerFrame aria-label="Photo">
        <ViewerWorld>
          <Photo />
        </ViewerWorld>
      </ViewerFrame>
      <div data-slot="row">
        <ViewerAction data-size="sm" value="out" aria-label="Zoom out">
          <ZoomOutIcon aria-hidden="true" />
        </ViewerAction>
        <ViewerAction data-size="sm" value="in" aria-label="Zoom in">
          <ZoomInIcon aria-hidden="true" />
        </ViewerAction>
        <ViewerAction data-size="sm" value="reset">
          Reset
        </ViewerAction>
        <ViewerZoom />
      </div>
    </Viewer>
  )
}

export { Example }
