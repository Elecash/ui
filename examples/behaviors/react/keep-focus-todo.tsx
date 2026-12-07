import * as React from "react"
import { definePrimitive, keepFocus } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const tasks: Record<string, { title: string; due: string }> = {
  tickets: { title: "Book train tickets", due: "Today" },
  plants: { title: "Water the plants", due: "Today" },
  dana: { title: "Reply to Dana", due: "Tomorrow" },
  card: { title: "Renew library card", due: "Friday" },
  dentist: { title: "Call the dentist", due: "Monday" },
}

type TodosState = { done: string[] }

const todos = definePrimitive({
  name: "todos",
  state: (): TodosState => ({ done: ["plants"] }),
  api: (context) => ({
    toggle(task: string) {
      const { done } = context.store.get()
      context.store.set({
        done: done.includes(task)
          ? done.filter((other) => other !== task)
          : [...done, task],
      })
      keepFocus(() => context.element("check", task))
    },
  }),
  slots: (slot) => ({
    root: slot<object, TodosState>({
      state: (state) => ({ done: state.done }),
    }),
    check: slot<{ value: string }>({
      props: { value: "string" },
      role: "checkbox",
      focus: "native",
      press: ({ api, key }) => api.toggle(key),
      attrs: (state, part) => ({
        type: "button",
        "aria-checked": String(state.done.includes(part.key)),
      }),
    }),
  }),
})

const parts = createParts(todos, { root: "div", check: "button" })

const Todos = parts.Root

const TodosCheck = parts.Check

function Example() {
  return (
    <Todos>
      {({ done }) =>
        ["To Do", "Done"].map((title) => {
          const shown =
            title === "Done"
              ? done
              : Object.keys(tasks).filter((task) => !done.includes(task))
          return (
            <section key={title} data-slot="todos-section">
              <h3>
                {title}
                <span data-slot="hint">{shown.length}</span>
              </h3>
              <ul aria-label={title}>
                {shown.map((task) => (
                  <li key={task}>
                    <label>
                      <TodosCheck value={task}>
                        <CheckIcon aria-hidden="true" />
                      </TodosCheck>
                      <span>{tasks[task].title}</span>
                    </label>
                    <span data-slot="hint">{tasks[task].due}</span>
                  </li>
                ))}
              </ul>
              {shown.length === 0 && (
                <p data-slot="hint">
                  {title === "Done" ? "Nothing done yet." : "All done."}
                </p>
              )}
            </section>
          )
        })
      }
    </Todos>
  )
}

export { Example }
