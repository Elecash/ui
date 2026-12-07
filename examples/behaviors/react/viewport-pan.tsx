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
import { useLog } from "../../shared/react/log"

type Step = { value: string; label: string; x: number; y: number }

type JourneyState = { viewport: Viewport; selected: string | null }

type JourneyOptions = { onSelect?: (value: string | null) => void }

const card = { width: 104, height: 36 }

const toolbar = 48

const steps: Step[] = [
  { value: "form", label: "Form sent", x: 24, y: 24 },
  { value: "check", label: "Check email", x: 200, y: 96 },
  { value: "welcome", label: "Send welcome", x: 376, y: 24 },
  { value: "remind", label: "Remind later", x: 376, y: 168 },
]

const journey = definePrimitive({
  name: "journey",
  options: { onSelect: "callback" },
  state: (_options: JourneyOptions): JourneyState => ({
    viewport: { x: 0, y: 0, zoom: 1 },
    selected: null,
  }),
  live: ["viewport"],
  api: (context) => {
    const viewport = createViewport<JourneyState>(context, {
      key: "viewport",
      surface: () => context.element("frame"),
      minZoom: () => 0.25,
      maxZoom: () => 2,
    })
    return {
      viewport,
      select(value: string | null) {
        if (context.store.get().selected !== value) {
          context.store.set({ selected: value })
          context.options().onSelect?.(value)
        }
      },
      act(action: string) {
        if (action === "fit") {
          viewport.fit(
            {
              left: Math.min(...steps.map((step) => step.x)),
              top: Math.min(...steps.map((step) => step.y)),
              right: Math.max(...steps.map((step) => step.x + card.width)),
              bottom: Math.max(...steps.map((step) => step.y + card.height)),
            },
            { padding: { top: 16, right: 16, bottom: toolbar + 16, left: 16 } }
          )
        } else {
          viewport.zoomBy(action === "in" ? 1.25 : 1 / 1.25)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    frame: slot({
      attrs: () => ({
        tabindex: "0",
        "aria-roledescription": "canvas",
        style: css({
          position: "relative",
          overflow: "clip",
          "touch-action": "none",
        }),
      }),
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { el, api }) =>
          event.target === el && api.viewport.pointerdown(event),
        click: (event, { el, api }) => event.target === el && api.select(null),
        keydown: (event, { api }) => api.viewport.keydown(event),
      },
      bind: (el, { api }) => api.viewport.bindPan(el),
    }),
    world: slot({
      attrs: () => ({
        style: css({ position: "absolute", left: "0", top: "0" }),
      }),
      live: live<JourneyState, any, object>((state, { api }) => ({
        style: api.viewport.style(state),
      })),
    }),
    step: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => {
        const step = steps.find((other) => other.value === key)!
        return {
          type: "button",
          "aria-pressed": state.selected === key ? "true" : "false",
          style: css({
            position: "absolute",
            left: `${step.x}px`,
            top: `${step.y}px`,
            width: `${card.width}px`,
            height: `${card.height}px`,
          }),
        }
      },
      press: ({ api, key }) => api.select(key),
      on: {
        focus: (_event, { el, api }) =>
          api.viewport.reveal(api.viewport.rectOf(el!), {
            padding: { top: 16, right: 16, bottom: toolbar + 16, left: 16 },
          }),
      },
    }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.act(key),
    }),
  }),
})

const parts = createParts(journey, {
  root: "div",
  frame: "div",
  world: "div",
  step: "button",
  action: "button",
})

const Journey = parts.Root

const JourneyFrame = parts.Frame

const JourneyWorld = parts.World

const JourneyStep = parts.Step

const JourneyAction = parts.Action

function Example() {
  const log = useLog()
  return (
    <Journey
      onSelect={(value) =>
        log(value ? `Selected ${value}` : "Nothing selected")
      }
    >
      <JourneyFrame aria-label="Signup flow">
        <JourneyWorld>
          {steps.map((step) => (
            <JourneyStep key={step.value} value={step.value}>
              {step.label}
            </JourneyStep>
          ))}
        </JourneyWorld>
      </JourneyFrame>
      <div data-slot="journey-toolbar">
        <JourneyAction data-size="sm" value="fit">
          Fit
        </JourneyAction>
        <JourneyAction data-size="sm" value="out" aria-label="Zoom out">
          <ZoomOutIcon aria-hidden="true" />
        </JourneyAction>
        <JourneyAction data-size="sm" value="in" aria-label="Zoom in">
          <ZoomInIcon aria-hidden="true" />
        </JourneyAction>
      </div>
    </Journey>
  )
}

export { Example }
