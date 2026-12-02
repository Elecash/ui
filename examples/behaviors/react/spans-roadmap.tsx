import * as React from "react"
import {
  createChange,
  createSpans,
  definePrimitive,
  type Span,
  type SpansDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

type Phase = Span & { title: string }

type RoadmapState = { phases: Phase[]; draft: SpansDraft<Phase> | null }

const teams = ["Design", "Web", "Mobile"]

const weeks = ["Week 1", "Week 3", "Week 5", "Week 7"]

const range = (phase: Phase) => `week ${phase.start + 1} to week ${phase.end}`

let made = 0

const roadmap = definePrimitive({
  name: "roadmap",
  state: (): RoadmapState => ({
    phases: [
      { id: "research", track: "Design", start: 0, end: 2, title: "Audit" },
      { id: "mockups", track: "Design", start: 2, end: 5, title: "Mockups" },
      { id: "checkout", track: "Web", start: 3, end: 7, title: "New checkout" },
      { id: "widgets", track: "Mobile", start: 1, end: 4, title: "Widgets" },
      { id: "beta", track: "Mobile", start: 5, end: 8, title: "Beta" },
    ],
    draft: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      spans: createSpans<RoadmapState, Phase>(context, {
        key: "phases",
        draft: "draft",
        set: (value, details) => change("phases", value, details),
        axis: "x",
        min: () => 0,
        max: () => 8,
        step: () => 1,
        overlap: false,
        tracks: () => teams,
        create: (span) => ({
          ...span,
          id: `phase-${++made}`,
          title: "New phase",
        }),
        label: (phase) => `${phase.title}, ${phase.track}, ${range(phase)}`,
        createAutoScroll: false,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    team: slot<{ value: string }, { phases: Phase[] }>({
      props: { value: "string" },
      state: (state, { api, key }) => ({
        phases: api.spans.spansOn(state, key),
      }),
      attrs: () => ({
        role: "group",
        style: "position:relative;touch-action:none;user-select:none",
      }),
      on: {
        pointerdown: (event, { api, key }) =>
          api.spans.trackPointerdown(event, key),
      },
      bind: (el, { api, key }) => api.spans.bindTrack(el, key),
    }),
    phase: slot<{ value: string }, { phase: Phase }>({
      props: { value: "string" },
      present: (state, { api, key }) =>
        api.spans.spans(state).some((phase) => phase.id === key),
      state: (state, { api, key }) => ({
        phase: api.spans.spans(state).find((phase) => phase.id === key)!,
      }),
      attrs: (state, { api, key }) => {
        const phase = api.spans.spans(state).find((other) => other.id === key)!
        return {
          tabindex: "0",
          "aria-label": `${phase.title}, ${phase.track}, ${range(phase)}`,
          ...api.spans.spanAttrs(state, key),
          style: api.spans.spanStyle(phase),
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

const parts = createParts(roadmap, { root: "div", team: "div", phase: "div" })

const Roadmap = parts.Root

const RoadmapTeam = parts.Team

const RoadmapPhase = parts.Phase

function Example() {
  return (
    <Roadmap>
      <div data-slot="lanes-row">
        <span data-slot="lanes-label" />
        <div data-slot="lanes-axis" aria-hidden="true">
          {weeks.map((week) => (
            <span key={week}>{week}</span>
          ))}
        </div>
      </div>
      {teams.map((team) => (
        <div key={team} data-slot="lanes-row">
          <span data-slot="lanes-label">{team}</span>
          <RoadmapTeam value={team} aria-label={team}>
            {({ phases }) =>
              phases.map((phase) => (
                <RoadmapPhase key={phase.id} value={phase.id}>
                  <span data-span-edge="start" />
                  {phase.title}
                  <span data-span-edge="end" />
                </RoadmapPhase>
              ))
            }
          </RoadmapTeam>
        </div>
      ))}
    </Roadmap>
  )
}

export { Example }
