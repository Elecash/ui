import * as React from "react"
import {
  createChange,
  createResize,
  css,
  definePrimitive,
  live,
  type ChangeDetails,
  type ResizeBox,
  type ResizeDraft,
  type ResizeReason,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { useLog } from "../../shared/react/log"

type MarksState = {
  boxes: Record<string, ResizeBox>
  draft: ResizeDraft | null
}

type MarksOptions = {
  defaultBoxes: Record<string, ResizeBox>
  onBoxesChange?: (
    boxes: Record<string, ResizeBox>,
    details: ChangeDetails<ResizeReason>
  ) => void
}

const stage = { width: 272, height: 176 }

const marks = definePrimitive({
  name: "marks",
  options: { defaultBoxes: "value", onBoxesChange: "callback" },
  state: (options: MarksOptions): MarksState => ({
    boxes: options.defaultBoxes,
    draft: null,
  }),
  live: ["draft"],
  api: (context) => {
    const change = createChange(context)
    const resize = createResize<MarksState>(context, {
      boxes: (state) => state.boxes,
      draft: "draft",
      set: (value, details) => change("boxes", value, details),
      min: () => ({ width: 16, height: 16 }),
      bounds: () => ({
        left: 0,
        top: 0,
        right: stage.width,
        bottom: stage.height,
      }),
      label: (key) => `Mark ${key}`,
    })
    const next = () => String(Object.keys(context.store.get().boxes).length + 1)
    return {
      resize,
      next,
      add: () =>
        resize.resizeTo(next(), { x: 104, y: 64, width: 64, height: 48 }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    stage: slot({
      attrs: () => ({
        role: "group",
        style: css({ position: "relative", "touch-action": "none" }),
      }),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target !== el) {
            return
          }
          const frame = el.getBoundingClientRect()
          api.resize.surfacePointerdown(
            event,
            api.next(),
            { x: event.clientX - frame.left, y: event.clientY - frame.top },
            el
          )
        },
      },
    }),
    mark: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        tabindex: "0",
        style: `${api.resize.boxStyle(state, key)};touch-action:none`,
      }),
      live: live<MarksState, any, { value: string }>((state, { api, key }) => ({
        style: api.resize.style(state, key),
      })),
      on: {
        pointerdown: (event, { el, api, key }) =>
          api.resize.pointerdown(event, key, "move", el!),
        keydown: (event, { api, key }) =>
          api.resize.keydown(event, key, "move"),
      },
    }),
    drawing: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live<MarksState, any, object>((state) => {
        const box =
          state.draft && !state.boxes[state.draft.key]
            ? state.draft.box
            : undefined
        return {
          hidden: box ? undefined : "",
          style:
            box &&
            css({
              left: `${box.x}px`,
              top: `${box.y}px`,
              width: `${box.width}px`,
              height: `${box.height}px`,
            }),
        }
      }),
    }),
    add: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.add(),
    }),
  }),
})

const parts = createParts(marks, {
  root: "div",
  stage: "div",
  mark: "div",
  drawing: "div",
  add: "button",
})

const Marks = parts.Root

const MarksStage = parts.Stage

const MarksItem = parts.Mark

const MarksDrawing = parts.Drawing

const MarksAdd = parts.Add

function Example() {
  const log = useLog()
  const [boxes, setBoxes] = React.useState<Record<string, ResizeBox>>({
    1: { x: 24, y: 24, width: 72, height: 56 },
  })
  return (
    <Marks
      data-slot="stack"
      defaultBoxes={boxes}
      onBoxesChange={(next) => {
        for (const [mark, box] of Object.entries(next)) {
          if (!boxes[mark]) {
            log(`Mark ${mark} drawn, ${box.width} × ${box.height}`)
          }
        }
        setBoxes(next)
      }}
    >
      <div data-slot="controls">
        <MarksAdd data-size="sm">Add Mark</MarksAdd>
      </div>
      <MarksStage aria-label="Photo">
        {Object.keys(boxes).map((mark) => (
          <MarksItem key={mark} value={mark} aria-label={`Mark ${mark}`}>
            {mark}
          </MarksItem>
        ))}
        <MarksDrawing />
      </MarksStage>
    </Marks>
  )
}

export { Example }
