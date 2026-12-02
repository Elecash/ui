<script lang="ts">
  import { useShortcut, useShortcutHint } from "@ui-sdk/svelte/shortcuts"

  type History = { past: string[][]; tasks: string[]; future: string[][] }

  let text = $state("")
  let history = $state.raw<History>({
    past: [],
    tasks: ["Book the flights"],
    future: [],
  })

  const add = (event: SubmitEvent) => {
    event.preventDefault()
    const task = text.trim()
    if (!task) {
      return
    }
    const { past, tasks } = history
    history = { past: [...past, tasks], tasks: [...tasks, task], future: [] }
    text = ""
  }
  const undo = () => {
    const { past, tasks, future } = history
    if (past.length) {
      history = {
        past: past.slice(0, -1),
        tasks: past.at(-1)!,
        future: [tasks, ...future],
      }
    }
  }
  const redo = () => {
    const { past, tasks, future } = history
    if (future.length) {
      history = {
        past: [...past, tasks],
        tasks: future[0],
        future: future.slice(1),
      }
    }
  }

  useShortcut("mod+z", undo, { allowInInput: false, description: "Undo" })
  useShortcut("mod+shift+z mod+y", redo, {
    allowInInput: false,
    description: "Redo",
  })
  const undoHint = useShortcutHint("mod+z")
  const redoHint = useShortcutHint("mod+shift+z mod+y")
</script>

<div data-slot="stack">
  <div data-slot="controls">
    <button
      type="button"
      aria-keyshortcuts={undoHint.ariaKeyshortcuts}
      onclick={undo}
    >
      Undo
      <kbd aria-hidden="true" data-slot="kbd">{undoHint.text}</kbd>
    </button>
    <button
      type="button"
      aria-keyshortcuts={redoHint.ariaKeyshortcuts}
      onclick={redo}
    >
      Redo
      <kbd aria-hidden="true" data-slot="kbd">{redoHint.text}</kbd>
    </button>
  </div>
  <form data-slot="row" onsubmit={add}>
    <input bind:value={text} aria-label="New task" placeholder="Add a task…" />
    <button type="submit">Add Task</button>
  </form>
  <ul data-slot="list" aria-label="Tasks">
    {#each history.tasks as task, index (index)}
      <li>{task}</li>
    {/each}
  </ul>
</div>
