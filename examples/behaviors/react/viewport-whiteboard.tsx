import * as React from "react"
import {
  createChange,
  createMove,
  createViewport,
  css,
  definePrimitive,
  live,
  type MoveDraft,
  type MovePoint,
  type Viewport,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const note = { width: 120, height: 72 }

const text: Record<string, string> = {
  research: "User interviews",
  pricing: "Pricing page",
  launch: "Launch plan",
}

type WhiteboardState = {
  viewport: Viewport
  notes: Record<string, MovePoint>
  moving: MoveDraft | null
}

const whiteboard = definePrimitive({
  name: "whiteboard",
  state: (): WhiteboardState => ({
    viewport: { x: 160, y: 160, zoom: 1 },
    notes: {
      research: { x: -128, y: -96 },
      pricing: { x: 8, y: -56 },
      launch: { x: -72, y: 24 },
    },
    moving: null,
  }),
  live: ["viewport", "moving"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const viewport = createViewport<WhiteboardState>(context, {
      key: "viewport",
      surface: () => context.element("frame"),
      minZoom: () => 0.5,
      maxZoom: () => 2,
    })
    const move = createMove<WhiteboardState>(context, {
      key: "notes",
      draft: "moving",
      set: (value, details) => change("notes", value, details),
      scale: () => viewport.get().zoom,
      step: () => 8,
      label: (key) => text[key] ?? "New note",
    })
    return {
      viewport,
      move,
      add() {
        const frame = context.element("frame")!.getBoundingClientRect()
        const center = viewport.toCanvas(
          frame.left + frame.width / 2,
          frame.top + frame.height / 2
        )
        const { notes } = store.get()
        store.set({
          notes: {
            ...notes,
            [`note-${Object.keys(notes).length + 1}`]: {
              x: Math.round((center.x - note.width / 2) / 8) * 8,
              y: Math.round((center.y - note.height / 2) / 8) * 8,
            },
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { notes: string[] }>({
      state: (state) => ({ notes: Object.keys(state.notes) }),
    }),
    frame: slot({
      attrs: () => ({
        tabindex: "0",
        style: css({
          position: "relative",
          overflow: "clip",
          "touch-action": "none",
        }),
      }),
      bind: (el, { api }) => {
        api.viewport.setViewport({
          x: el.clientWidth / 2,
          y: el.clientHeight / 2,
          zoom: 1,
        })
      },
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { el, api }) =>
          event.target === el && api.viewport.pointerdown(event),
        keydown: (event, { el, api }) =>
          event.target === el && api.viewport.keydown(event),
      },
    }),
    world: slot({
      attrs: () => ({
        style: css({ position: "absolute", left: "0", top: "0" }),
      }),
      live: live<WhiteboardState, any, object>((state, { api }) => ({
        style: api.viewport.style(state),
      })),
    }),
    note: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        role: "group",
        "aria-label": text[key] ?? "New note",
        tabindex: "0",
        style: css({
          position: "absolute",
          left: `${state.notes[key]?.x ?? 0}px`,
          top: `${state.notes[key]?.y ?? 0}px`,
          "touch-action": "none",
        }),
      }),
      live: live<WhiteboardState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-dragging": api.move.dragging(state, key) ? "" : undefined,
          style: api.move.style(state, key),
        })
      ),
      on: {
        focus: (_event, { el, api }) =>
          api.viewport.reveal(api.viewport.rectOf(el!)),
        keydown: (event, { api, key }) => api.move.keydown(event, key),
        pointerdown: (event, { el, api, key }) =>
          api.move.pointerdown(event, key, el!),
      },
    }),
    add: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.add(),
    }),
  }),
})

const parts = createParts(whiteboard, {
  root: "div",
  frame: "div",
  world: "div",
  note: "div",
  add: "button",
})

const Whiteboard = parts.Root

const WhiteboardFrame = parts.Frame

const WhiteboardWorld = parts.World

const WhiteboardNote = parts.Note

const WhiteboardAdd = parts.Add

function Example() {
  return (
    <Whiteboard>
      {({ notes }) => (
        <>
          <div data-slot="controls">
            <WhiteboardAdd data-size="sm">Add Note</WhiteboardAdd>
          </div>
          <WhiteboardFrame aria-label="Whiteboard">
            <WhiteboardWorld>
              {notes.map((name) => (
                <WhiteboardNote key={name} value={name}>
                  {text[name] ?? "New note"}
                </WhiteboardNote>
              ))}
            </WhiteboardWorld>
          </WhiteboardFrame>
        </>
      )}
    </Whiteboard>
  )
}

export { Example }
