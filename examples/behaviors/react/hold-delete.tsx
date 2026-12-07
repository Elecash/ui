import * as React from "react"
import { announce, bindHold, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const actions: Record<
  string,
  {
    title: string
    description: string
    done: string
    label: string
    delay: number
  }
> = {
  reset: {
    title: "Reset analytics",
    description: "Clear every chart and start counting from zero.",
    done: "Analytics were reset.",
    label: "Hold to Reset",
    delay: 1000,
  },
  archive: {
    title: "Archive project",
    description: "Hide it from the dashboard and pause deployments.",
    done: "Launch Site is archived.",
    label: "Hold to Archive",
    delay: 1000,
  },
  delete: {
    title: "Delete project",
    description: "Remove Launch Site and its 12 deployments.",
    done: "Launch Site will be deleted in 30 days.",
    label: "Hold to Delete",
    delay: 2000,
  },
}

type DangerZoneState = { done: string[]; early: string | null }

const dangerZone = definePrimitive({
  name: "danger-zone",
  state: (): DangerZoneState => ({ done: [], early: null }),
  api: ({ store }) => ({
    confirm(key: string) {
      store.set({ done: [...store.get().done, key], early: null })
      announce(actions[key].done)
    },
    undo(key: string) {
      store.set({ done: store.get().done.filter((other) => other !== key) })
      announce(`${actions[key].title}: undone.`)
    },
    remind(key: string) {
      store.set({ early: key })
      announce("Keep holding until the button fills.")
    },
  }),
  slots: (slot) => ({
    root: slot<object, DangerZoneState>({
      state: (state) => ({ done: state.done, early: state.early }),
    }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "data-done": state.done.includes(key) ? "" : undefined,
      }),
      press: ({ api, key, store }) =>
        store.get().done.includes(key) ? api.undo(key) : api.remind(key),
      bind: (el, { api, key, store }) =>
        bindHold(el, {
          delay: actions[key].delay,
          disabled: () => store.get().done.includes(key),
          onPress: () => store.set({ early: null }),
          onHold: () => api.confirm(key),
        }),
    }),
  }),
})

const parts = createParts(dangerZone, { root: "section", action: "button" })

const DangerZone = parts.Root

const DangerZoneAction = parts.Action

function Example() {
  const id = React.useId()
  return (
    <DangerZone aria-labelledby={`${id}-title`}>
      {({ done, early }) => (
        <>
          <header>
            <h3 id={`${id}-title`}>Danger Zone</h3>
            <p data-slot="hint">
              These actions affect everyone who works on Launch Site.
            </p>
          </header>
          <ul>
            {Object.entries(actions).map(([key, action]) => (
              <li key={key}>
                <div>
                  <strong>{action.title}</strong>
                  <span id={`${id}-${key}`} data-slot="hint">
                    {done.includes(key)
                      ? action.done
                      : early === key
                        ? "Keep holding until the button fills."
                        : action.description}
                  </span>
                </div>
                <DangerZoneAction value={key} aria-describedby={`${id}-${key}`}>
                  {done.includes(key) ? "Undo" : action.label}
                </DangerZoneAction>
              </li>
            ))}
          </ul>
        </>
      )}
    </DangerZone>
  )
}

export { Example }
