import * as React from "react"
import { announce, definePrimitive, keepFocus } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { ArrowRightIcon } from "lucide-react"

const stages = ["Applied", "Interview", "Offer"]

const people: Record<string, { name: string; role: string; stage: number }> = {
  amara: { name: "Amara", role: "Designer", stage: 0 },
  diego: { name: "Diego", role: "Analyst", stage: 1 },
  lena: { name: "Lena", role: "Support lead", stage: 0 },
  noah: { name: "Noah", role: "Developer", stage: 2 },
  priya: { name: "Priya", role: "Engineer", stage: 1 },
}

const start = Object.fromEntries(
  Object.entries(people).map(([key, person]) => [key, person.stage])
)

type HiringState = { stage: Record<string, number> }

const hiring = definePrimitive({
  name: "hiring",
  state: (): HiringState => ({ stage: start }),
  api: (context) => ({
    advance(person: string) {
      const { stage } = context.store.get()
      const next = stage[person] + 1
      context.store.set({ stage: { ...stage, [person]: next } })
      announce(`${people[person].name} moved to ${stages[next]}.`)
      keepFocus(() => {
        const arrow = context.element("advance", person)
        return arrow ?? context.element("card", person)
      })
    },
    reset() {
      context.store.set({ stage: start })
    },
  }),
  slots: (slot) => ({
    root: slot<object, HiringState>({
      state: (state) => ({ stage: state.stage }),
    }),
    card: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ tabindex: "-1" }),
    }),
    advance: slot<{ value: string }>({
      props: { value: "string" },
      present: (state, part) => state.stage[part.key] < stages.length - 1,
      attrs: (state, part) => ({
        type: "button",
        "aria-label": `Move ${people[part.key].name} to ${stages[state.stage[part.key] + 1]}`,
      }),
      press: ({ api, key }) => api.advance(key),
    }),
    reset: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.reset(),
    }),
  }),
})

const parts = createParts(hiring, {
  root: "div",
  card: "li",
  advance: "button",
  reset: "button",
})

const Hiring = parts.Root

const HiringCard = parts.Card

const HiringAdvance = parts.Advance

const HiringReset = parts.Reset

function Example() {
  return (
    <Hiring>
      {({ stage }) => (
        <>
          <div data-slot="controls">
            <HiringReset>Start Over</HiringReset>
          </div>
          <div data-slot="hiring-board">
            {stages.map((title, index) => {
              const shown = Object.keys(people).filter(
                (person) => stage[person] === index
              )
              return (
                <section key={title} data-slot="hiring-stage">
                  <h3>
                    {title}
                    <span data-slot="hint">{shown.length}</span>
                  </h3>
                  <ul aria-label={title}>
                    {shown.map((person) => (
                      <HiringCard key={person} value={person}>
                        <span data-slot="hiring-person">
                          <strong>{people[person].name}</strong>
                          <span data-slot="hint">{people[person].role}</span>
                        </span>
                        <HiringAdvance value={person}>
                          <ArrowRightIcon aria-hidden="true" />
                        </HiringAdvance>
                      </HiringCard>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        </>
      )}
    </Hiring>
  )
}

export { Example }
