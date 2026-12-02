import { useShortcut, useShortcutHint } from "@ui-sdk/react/shortcuts"
import * as React from "react"

type History = { past: string[][]; tasks: string[]; future: string[][] }

export function Example() {
  const [text, setText] = React.useState("")
  const [history, setHistory] = React.useState<History>({
    past: [],
    tasks: ["Book the flights"],
    future: [],
  })
  const add = () => {
    const task = text.trim()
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
  const undo = () =>
    setHistory((now) =>
      now.past.length
        ? {
            past: now.past.slice(0, -1),
            tasks: now.past.at(-1)!,
            future: [now.tasks, ...now.future],
          }
        : now
    )
  const redo = () =>
    setHistory((now) =>
      now.future.length
        ? {
            past: [...now.past, now.tasks],
            tasks: now.future[0],
            future: now.future.slice(1),
          }
        : now
    )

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
          aria-keyshortcuts={undoHint.ariaKeyshortcuts}
        >
          Undo
          <kbd aria-hidden="true" data-slot="kbd">
            {undoHint.text}
          </kbd>
        </button>
        <button
          type="button"
          onClick={redo}
          aria-keyshortcuts={redoHint.ariaKeyshortcuts}
        >
          Redo
          <kbd aria-hidden="true" data-slot="kbd">
            {redoHint.text}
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
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit">Add Task</button>
      </form>
      <ul data-slot="list" aria-label="Tasks">
        {history.tasks.map((task, index) => (
          <li key={index}>{task}</li>
        ))}
      </ul>
    </div>
  )
}
