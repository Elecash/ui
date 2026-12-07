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

type Person = {
  name: string
  role: string
  x: number
  y: number
  reportsTo?: string
}

const card = { width: 120, height: 44 }

const people: Record<string, Person> = {
  maya: { name: "Maya Chen", role: "CEO", x: 340, y: 0 },
  leo: { name: "Leo Park", role: "Design", x: 68, y: 84, reportsTo: "maya" },
  ana: {
    name: "Ana Silva",
    role: "Engineering",
    x: 340,
    y: 84,
    reportsTo: "maya",
  },
  sam: { name: "Sam Reed", role: "Sales", x: 680, y: 84, reportsTo: "maya" },
  ivy: { name: "Ivy Tran", role: "Brand", x: 0, y: 168, reportsTo: "leo" },
  tom: { name: "Tom Ruiz", role: "Product", x: 136, y: 168, reportsTo: "leo" },
  raj: { name: "Raj Patel", role: "Web", x: 272, y: 168, reportsTo: "ana" },
  zoe: { name: "Zoe Kim", role: "Mobile", x: 408, y: 168, reportsTo: "ana" },
  kai: { name: "Kai Berg", role: "Data", x: 544, y: 168, reportsTo: "ana" },
  uma: { name: "Uma Diaz", role: "Accounts", x: 680, y: 168, reportsTo: "sam" },
}

const everyone = { left: 0, top: 0, right: 800, bottom: 212 }

type ChartState = { viewport: Viewport }

const chart = definePrimitive({
  name: "org",
  state: (): ChartState => ({ viewport: { x: -64, y: 48, zoom: 1 } }),
  live: ["viewport"],
  api: (context) => {
    const viewport = createViewport<ChartState>(context, {
      key: "viewport",
      surface: () => context.element("frame"),
      minZoom: () => 0.25,
      maxZoom: () => 2,
      message: (zoom) => `Chart at ${Math.round(zoom * 100)} percent`,
    })
    return {
      viewport,
      act(action: string) {
        if (action === "fit") {
          viewport.fit(everyone, { padding: 16 })
        } else if (action === "in") {
          viewport.zoomBy(1.25)
        } else if (action === "out") {
          viewport.zoomBy(0.8)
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
      bind: (el, { api }) => {
        const middle = (everyone.left + everyone.right) / 2
        api.viewport.setViewport({
          x: el.clientWidth / 2 - middle,
          y: 48,
          zoom: 1,
        })
      },
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { api }) => {
          if (!(event.target as Element).closest("button")) {
            api.viewport.pointerdown(event)
          }
        },
        keydown: (event, { api }) => api.viewport.keydown(event),
      },
    }),
    world: slot({
      attrs: () => ({
        style: css({ position: "absolute", left: "0", top: "0" }),
      }),
      live: live<ChartState, any, object>((state, { api }) => ({
        style: api.viewport.style(state),
      })),
    }),
    person: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => ({
        type: "button",
        style: css({
          position: "absolute",
          left: `${people[key].x}px`,
          top: `${people[key].y}px`,
          width: `${card.width}px`,
          height: `${card.height}px`,
        }),
      }),
      on: {
        focus: (_event, { el, api }) =>
          api.viewport.reveal(api.viewport.rectOf(el!), { padding: 16 }),
      },
    }),
    zoom: slot({
      live: live<ChartState, any, object>((state) => ({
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

const parts = createParts(chart, {
  root: "div",
  frame: "div",
  world: "div",
  person: "button",
  zoom: "span",
  action: "button",
})

const Chart = parts.Root

const ChartFrame = parts.Frame

const ChartWorld = parts.World

const ChartPerson = parts.Person

const ChartZoom = parts.Zoom

const ChartAction = parts.Action

function Lines() {
  return (
    <svg aria-hidden="true" width={everyone.right} height={everyone.bottom}>
      {Object.entries(people).map(([key, person]) => {
        const manager = person.reportsTo && people[person.reportsTo]
        if (!manager) {
          return null
        }
        const fromX = manager.x + card.width / 2
        const fromY = manager.y + card.height
        const toX = person.x + card.width / 2
        const midY = (fromY + person.y) / 2
        return (
          <path key={key} d={`M${fromX} ${fromY}V${midY}H${toX}V${person.y}`} />
        )
      })}
    </svg>
  )
}

function Example() {
  return (
    <Chart>
      <ChartFrame aria-label="Team chart">
        <ChartWorld>
          <Lines />
          {Object.entries(people).map(([key, person]) => (
            <ChartPerson key={key} value={key}>
              <strong>{person.name}</strong>
              <span data-slot="hint">{person.role}</span>
            </ChartPerson>
          ))}
        </ChartWorld>
      </ChartFrame>
      <div data-slot="row">
        <ChartAction data-size="sm" value="out" aria-label="Zoom out">
          <ZoomOutIcon aria-hidden="true" />
        </ChartAction>
        <ChartAction data-size="sm" value="in" aria-label="Zoom in">
          <ZoomInIcon aria-hidden="true" />
        </ChartAction>
        <ChartAction data-size="sm" value="fit">
          Show Everyone
        </ChartAction>
        <ChartZoom />
      </div>
    </Chart>
  )
}

export { Example }
