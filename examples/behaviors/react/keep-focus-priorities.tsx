import * as React from "react"
import { announce, definePrimitive, keepFocus } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"

const projects: Record<string, { title: string; team: string }> = {
  checkout: { title: "Faster checkout", team: "Payments" },
  search: { title: "Saved searches", team: "Discovery" },
  dark: { title: "Dark mode", team: "Design" },
  offline: { title: "Offline drafts", team: "Mobile" },
  exports: { title: "Invoice exports", team: "Billing" },
}

type PrioritiesState = { order: string[] }

const priorities = definePrimitive({
  name: "priorities",
  state: (): PrioritiesState => ({ order: Object.keys(projects) }),
  api: (context) => ({
    move(project: string, by: -1 | 1) {
      const order = [...context.store.get().order]
      const from = order.indexOf(project)
      const to = from + by
      order.splice(to, 0, ...order.splice(from, 1))
      context.store.set({ order })
      announce(
        `${projects[project].title} is now ${to + 1} of ${order.length}.`
      )
      const pressed = by < 0 ? "up" : "down"
      const other = by < 0 ? "down" : "up"
      const atEdge = to === 0 || to === order.length - 1
      keepFocus(() => context.element(atEdge ? other : pressed, project))
    },
  }),
  slots: (slot) => ({
    root: slot<object, PrioritiesState>({
      state: (state) => ({ order: state.order }),
    }),
    up: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-label": `Move ${projects[part.key].title} up`,
        disabled: state.order[0] === part.key ? "" : undefined,
      }),
      press: ({ api, key }) => api.move(key, -1),
    }),
    down: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-label": `Move ${projects[part.key].title} down`,
        disabled: state.order.at(-1) === part.key ? "" : undefined,
      }),
      press: ({ api, key }) => api.move(key, 1),
    }),
  }),
})

const parts = createParts(priorities, {
  root: "ol",
  up: "button",
  down: "button",
})

const Priorities = parts.Root

const PrioritiesUp = parts.Up

const PrioritiesDown = parts.Down

function Example() {
  return (
    <Priorities aria-label="Priorities for this quarter">
      {({ order }) =>
        order.map((project, index) => (
          <li key={project}>
            <span data-slot="priorities-rank">{index + 1}</span>
            <span data-slot="priorities-project">
              <strong>{projects[project].title}</strong>
              <span data-slot="hint">{projects[project].team}</span>
            </span>
            <PrioritiesUp value={project}>
              <ArrowUpIcon aria-hidden="true" />
            </PrioritiesUp>
            <PrioritiesDown value={project}>
              <ArrowDownIcon aria-hidden="true" />
            </PrioritiesDown>
          </li>
        ))
      }
    </Priorities>
  )
}

export { Example }
