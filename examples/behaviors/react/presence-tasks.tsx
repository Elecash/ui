import * as React from "react"
import { CheckIcon } from "lucide-react"
import { animateIn, animateOut, announce, definePrimitive } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { createParts } from "@ui-sdk/react/primitive"

const today = [
  { key: "reply", title: "Reply to Maya" },
  { key: "plants", title: "Water the plants" },
  { key: "haircut", title: "Book a haircut" },
  { key: "parcel", title: "Return the parcel" },
]

type Task = { key: string; title: string }

type ChoresState = {
  tasks: Task[]
  leaving: string[]
  done: number
}

const chores = definePrimitive({
  name: "chores",
  state: (): ChoresState => ({ tasks: today, leaving: [], done: 0 }),
  api: (context) => {
    const { store } = context
    const added = new Set<string>()
    let count = 0
    return {
      isNew: (key: string) => added.has(key),
      add(event: SubmitEvent, form: HTMLFormElement) {
        event.preventDefault()
        const title = new FormData(form).get("title")?.toString().trim()
        form.reset()
        if (!title) {
          return
        }
        const key = `task-${++count}`
        added.add(key)
        store.set({ tasks: [...store.get().tasks, { key, title }] })
      },
      complete(key: string) {
        const { tasks, leaving, done } = store.get()
        if (leaving.includes(key)) {
          return
        }
        const staying = tasks.filter(
          (task) => task.key === key || !leaving.includes(task.key)
        )
        const index = staying.findIndex((task) => task.key === key)
        if (context.element("task", key)?.contains(document.activeElement)) {
          const next = staying[index + 1] ?? staying[index - 1]
          const target = next
            ? context.element("complete", next.key)
            : context.element("input")
          target?.focus()
        }
        store.set({ leaving: [...leaving, key], done: done + 1 })
        announce(`${staying[index].title} done.`)
      },
      remove(key: string) {
        const { tasks, leaving } = store.get()
        store.set({
          tasks: tasks.filter((task) => task.key !== key),
          leaving: leaving.filter((other) => other !== key),
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { tasks: Task[]; done: number }>({
      state: (state) => ({ tasks: state.tasks, done: state.done }),
    }),
    form: slot({
      on: {
        submit: (event, { el, api }) => api.add(event, el as HTMLFormElement),
      },
    }),
    input: slot({ attrs: () => ({ name: "title", autocomplete: "off" }) }),
    list: slot({}),
    task: slot<{ value: string }>({
      props: { value: "string" },
      bind: (el, { api, key, store }) => {
        let stop = api.isNew(key) ? animateIn(el) : undefined
        const unsubscribe = store.subscribe(() => {
          if (
            store.get().leaving.includes(key) &&
            !el.hasAttribute("data-ending-style")
          ) {
            stop?.()
            stop = animateOut(el, () => api.remove(key))
          }
        })
        return () => {
          unsubscribe()
          stop?.()
        }
      },
    }),
    complete: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.complete(key),
    }),
  }),
})

const parts = createParts(chores, {
  root: "div",
  form: "form",
  input: "input",
  list: "ul",
  task: "li",
  complete: "button",
})

const Chores = parts.Root

const ChoresForm = parts.Form

const ChoresInput = parts.Input

const ChoresList = parts.List

const ChoresTask = parts.Task

const ChoresComplete = parts.Complete

function Example() {
  return (
    <Chores>
      {({ tasks, done }) => (
        <>
          <div data-slot="chores-head">
            <h3>Today</h3>
            <span data-slot="hint">{done} done</span>
          </div>
          <ChoresForm>
            <ChoresInput
              render={<Input />}
              aria-label="New task"
              placeholder="Add a task"
            />
            <Button type="submit">Add</Button>
          </ChoresForm>
          <ChoresList aria-label="Today">
            {tasks.map(({ key, title }) => (
              <ChoresTask key={key} value={key}>
                <div data-slot="chores-line">
                  <ChoresComplete value={key} aria-label={`Complete ${title}`}>
                    <CheckIcon aria-hidden="true" />
                  </ChoresComplete>
                  <span>{title}</span>
                </div>
              </ChoresTask>
            ))}
          </ChoresList>
          {tasks.length === 0 && <p data-slot="hint">All done for today.</p>}
        </>
      )}
    </Chores>
  )
}

export { Example }
