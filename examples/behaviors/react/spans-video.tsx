import * as React from "react"
import {
  createChange,
  createSpans,
  definePrimitive,
  spansMessage,
  type Span,
  type SpansDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { LockIcon } from "lucide-react"

type Clip = Span & { title: string; locked?: boolean }

type ReelState = { clips: Clip[]; draft: SpansDraft<Clip> | null }

const layers = ["Video", "Music", "Titles"]

const marks = ["0:00", "0:10", "0:20"]

const clock = (seconds: number) =>
  `0:${String(Math.round(seconds)).padStart(2, "0")}`

const reel = definePrimitive({
  name: "reel",
  state: (): ReelState => ({
    clips: [
      {
        id: "logo",
        track: "Video",
        start: 0,
        end: 4,
        title: "Logo",
        locked: true,
      },
      { id: "intro", track: "Video", start: 4, end: 14, title: "Intro" },
      { id: "demo", track: "Video", start: 14, end: 30, title: "Demo" },
      { id: "theme", track: "Music", start: 0, end: 22, title: "Theme" },
      { id: "name", track: "Titles", start: 5, end: 11, title: "Name" },
      { id: "outro", track: "Titles", start: 24, end: 30, title: "End" },
    ],
    draft: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      spans: createSpans<ReelState, Clip>(context, {
        key: "clips",
        draft: "draft",
        set: (value, details) => change("clips", value, details),
        axis: "x",
        min: () => 0,
        max: () => 30,
        step: () => 1,
        minSize: () => 2,
        overlap: false,
        tracks: () => layers,
        disabled: (clip) => !!clip.locked,
        label: (clip) =>
          `${clip.title}, ${clock(clip.start)} to ${clock(clip.end)}`,
        message: (message) =>
          message.type === "resize"
            ? `${message.span.title} is ${message.span.end - message.span.start} seconds long.`
            : spansMessage(message),
        createAutoScroll: false,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    layer: slot<{ value: string }, { clips: Clip[] }>({
      props: { value: "string" },
      state: (state, { api, key }) => ({
        clips: api.spans.spansOn(state, key),
      }),
      attrs: () => ({
        role: "group",
        style: "position:relative;touch-action:none;user-select:none",
      }),
      bind: (el, { api, key }) => api.spans.bindTrack(el, key),
    }),
    clip: slot<{ value: string }, { clip: Clip; resizing: boolean }>({
      props: { value: "string" },
      present: (state, { api, key }) =>
        api.spans.spans(state).some((clip) => clip.id === key),
      state: (state, { api, key }) => ({
        clip: api.spans.spans(state).find((clip) => clip.id === key)!,
        resizing: api.spans.action(state, key) === "resize",
      }),
      attrs: (state, { api, key }) => {
        const clip = api.spans.spans(state).find((other) => other.id === key)!
        return {
          tabindex: "0",
          "aria-label": `${clip.title}, ${clock(clip.start)} to ${clock(clip.end)}`,
          "aria-disabled": clip.locked ? "true" : undefined,
          ...api.spans.spanAttrs(state, key),
          style: api.spans.spanStyle(clip),
        }
      },
      on: {
        pointerdown: (event, { api, key }) =>
          api.spans.spanPointerdown(event, key),
        keydown: (event, { api, key }) => api.spans.keydown(event, key),
      },
      bind: (el, { api, key }) => api.spans.bindSpan(el, key),
    }),
  }),
})

const parts = createParts(reel, { root: "div", layer: "div", clip: "div" })

const Reel = parts.Root

const ReelLayer = parts.Layer

const ReelClip = parts.Clip

function Example() {
  return (
    <Reel>
      <div data-slot="lanes-row">
        <span data-slot="lanes-label" />
        <div data-slot="lanes-axis" aria-hidden="true">
          {marks.map((mark) => (
            <span key={mark}>{mark}</span>
          ))}
        </div>
      </div>
      {layers.map((layer) => (
        <div key={layer} data-slot="lanes-row">
          <span data-slot="lanes-label">{layer}</span>
          <ReelLayer value={layer} aria-label={layer}>
            {({ clips }) =>
              clips.map((clip) => (
                <ReelClip key={clip.id} value={clip.id}>
                  {({ clip, resizing }) => (
                    <>
                      {!clip.locked && <span data-span-edge="start" />}
                      {clip.locked && <LockIcon aria-hidden="true" />}
                      {resizing ? `${clip.end - clip.start}s` : clip.title}
                      {!clip.locked && <span data-span-edge="end" />}
                    </>
                  )}
                </ReelClip>
              ))
            }
          </ReelLayer>
        </div>
      ))}
    </Reel>
  )
}

export { Example }
