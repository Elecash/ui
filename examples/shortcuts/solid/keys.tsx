import { useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts"
import { createSignal, For } from "solid-js"

type History = { past: string[][]; tasks: string[]; future: string[][] }

export function Example() {
  const [text, setText] = createSignal("")
  const [history, setHistory] = createSignal<History>({
    past: [],
    tasks: ["Book the flights"],
    future: [],
  })
  const add = () => {
    const task = text().trim()
    if (!task) {
      return
    }
    setHistory(({ past, tasks }) => ({
      past: [...past, tasks],
      tasks: [...tasks, task],
      future: [],
    }))
    setText("")
  }
  const undo = () => {
    setHistory((now) =>
      now.past.length
        ? {
            past: now.past.slice(0, -1),
            tasks: now.past.at(-1)!,
            future: [now.tasks, ...now.future],
          }
        : now
    )
  }
  const redo = () => {
    setHistory((now) =>
      now.future.length
        ? {
            past: [...now.past, now.tasks],
            tasks: now.future[0],
            future: now.future.slice(1),
          }
        : now
    )
  }

  useShortcut("mod+z", undo, { allowInInput: false, description: "Undo" })
  useShortcut("mod+shift+z mod+y", redo, {
    allowInInput: false,
    description: "Redo",
  })
  const undoHint = useShortcutHint("mod+z")
  const redoHint = useShortcutHint("mod+shift+z mod+y")

  return (
    <div data-slot="stack">
      <div data-slot="controls">
        <button
          type="button"
          onClick={undo}
          aria-keyshortcuts={undoHint.ariaKeyshortcuts()}
        >
          Undo
          <kbd aria-hidden="true" data-slot="kbd">
            {undoHint.text()}
          </kbd>
        </button>
        <button
          type="button"
          onClick={redo}
          aria-keyshortcuts={redoHint.ariaKeyshortcuts()}
        >
          Redo
          <kbd aria-hidden="true" data-slot="kbd">
            {redoHint.text()}
          </kbd>
        </button>
      </div>
      <form
        data-slot="row"
        onSubmit={(event) => {
          event.preventDefault()
          add()
        }}
      >
        <input
          aria-label="New task"
          placeholder="Add a task…"
          value={text()}
          onInput={(event) => setText(event.currentTarget.value)}
        />
        <button type="submit">Add Task</button>
      </form>
      <ul data-slot="list" aria-label="Tasks">
        <For each={history().tasks}>{(task) => <li>{task}</li>}</For>
      </ul>
    </div>
  )
}
