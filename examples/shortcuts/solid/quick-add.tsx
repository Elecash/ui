import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/solid/dialog"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import {
  shortcuts,
  useShortcut,
  useShortcutHint,
} from "@ui-sdk/solid/shortcuts"
import { createSignal, For, onCleanup } from "solid-js"

export function Example() {
  const [tasks, setTasks] = createSignal(["Renew the domain", "Reply to Ada"])
  const [open, setOpen] = createSignal(false)
  let form: HTMLFormElement | undefined
  const submitHint = useShortcutHint("mod+enter")

  onCleanup(() => shortcuts.setScope("tasks", false))

  useShortcut(
    "c",
    () => {
      setOpen(true)
    },
    { scope: "tasks", description: "New task" }
  )
  useShortcut("mod+enter", () => form?.requestSubmit(), {
    layer: () => form,
    description: "Add the task",
  })

  return (
    <div
      data-slot="todo"
      onFocusIn={() => shortcuts.setScope("tasks", true)}
      onFocusOut={() => shortcuts.setScope("tasks", false)}
    >
      <ul aria-label="Tasks" tabindex={0} data-slot="list">
        <For each={tasks()}>{(task) => <li>{task}</li>}</For>
      </ul>
      <button type="button" aria-keyshortcuts="C" onClick={() => setOpen(true)}>
        New Task
        <kbd aria-hidden="true" data-slot="kbd">
          C
        </kbd>
      </button>
      <Dialog open={open()} onOpenChange={setOpen}>
        <DialogBackdrop />
        <DialogContent>
          <DialogTitle>New task</DialogTitle>
          <form
            ref={(element) => (form = element)}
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
                aria-keyshortcuts={submitHint.ariaKeyshortcuts()}
              >
                Add Task
                <kbd aria-hidden="true" data-slot="kbd">
                  {submitHint.text()}
                </kbd>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
