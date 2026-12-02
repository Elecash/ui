import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  shortcuts,
  useShortcut,
  useShortcutHint,
} from "@ui-sdk/react/shortcuts"
import * as React from "react"

export function Example() {
  const [tasks, setTasks] = React.useState(["Renew the domain", "Reply to Ada"])
  const [open, setOpen] = React.useState(false)
  const form = React.useRef<HTMLFormElement>(null)
  const submitHint = useShortcutHint("mod+enter")

  React.useEffect(() => () => shortcuts.setScope("tasks", false), [])

  useShortcut("c", () => setOpen(true), {
    scope: "tasks",
    description: "New task",
  })
  useShortcut("mod+enter", () => form.current?.requestSubmit(), {
    layer: form,
    description: "Add the task",
  })

  return (
    <div
      data-slot="todo"
      onFocus={() => shortcuts.setScope("tasks", true)}
      onBlur={() => shortcuts.setScope("tasks", false)}
    >
      <ul aria-label="Tasks" tabIndex={0} data-slot="list">
        {tasks.map((task) => (
          <li key={task}>{task}</li>
        ))}
      </ul>
      <button type="button" aria-keyshortcuts="C" onClick={() => setOpen(true)}>
        New Task
        <kbd aria-hidden="true" data-slot="kbd">
          C
        </kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogBackdrop />
        <DialogContent>
          <DialogTitle>New task</DialogTitle>
          <form
            ref={form}
            data-slot="stack"
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              setTasks((all) => [...all, String(data.get("title"))])
              setOpen(false)
            }}
          >
            <Field>
              <FieldLabel>Title</FieldLabel>
              <Input name="title" required placeholder="Book flights" />
            </Field>
            <Field>
              <FieldLabel>Notes</FieldLabel>
              <textarea name="notes" rows={3} />
            </Field>
            <div data-slot="row">
              <DialogClose>Cancel</DialogClose>
              <button
                data-variant="solid"
                type="submit"
                aria-keyshortcuts={submitHint.ariaKeyshortcuts}
              >
                Add Task
                <kbd aria-hidden="true" data-slot="kbd">
                  {submitHint.text}
                </kbd>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
