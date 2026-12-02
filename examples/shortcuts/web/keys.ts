import { ariaKeyshortcuts, formatShortcut, registerShortcut } from "@ui-sdk/web"

type History = { past: string[][]; tasks: string[]; future: string[][] }

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <div data-slot="stack">
      <div data-slot="controls">
        <button type="button" data-action="undo" aria-keyshortcuts="${ariaKeyshortcuts("mod+z")}">Undo <kbd aria-hidden="true" data-slot="kbd">${formatShortcut("mod+z")}</kbd></button>
        <button type="button" data-action="redo" aria-keyshortcuts="${ariaKeyshortcuts("mod+shift+z mod+y")}">Redo <kbd aria-hidden="true" data-slot="kbd">${formatShortcut("mod+shift+z mod+y")}</kbd></button>
      </div>
      <form data-slot="row">
        <input aria-label="New task" placeholder="Add a task…" />
        <button type="submit">Add Task</button>
      </form>
      <ul data-slot="list" aria-label="Tasks"></ul>
    </div>
  `
  const input = root.querySelector("input")!
  const list = root.querySelector("ul")!
  let history: History = { past: [], tasks: ["Book the flights"], future: [] }
  const show = (next: History) => {
    history = next
    list.replaceChildren(
      ...next.tasks.map((task) => {
        const item = document.createElement("li")
        item.textContent = task
        return item
      })
    )
  }
  show(history)

  const undo = () => {
    const { past, tasks, future } = history
    if (past.length) {
      show({
        past: past.slice(0, -1),
        tasks: past.at(-1)!,
        future: [tasks, ...future],
      })
    }
  }
  const redo = () => {
    const { past, tasks, future } = history
    if (future.length) {
      show({
        past: [...past, tasks],
        tasks: future[0],
        future: future.slice(1),
      })
    }
  }
  root.querySelector("form")!.addEventListener("submit", (event) => {
    event.preventDefault()
    const task = input.value.trim()
    if (!task) {
      return
    }
    const { past, tasks } = history
    show({ past: [...past, tasks], tasks: [...tasks, task], future: [] })
    input.value = ""
  })
  root.querySelector('[data-action="undo"]')!.addEventListener("click", undo)
  root.querySelector('[data-action="redo"]')!.addEventListener("click", redo)

  const offs = [
    registerShortcut("mod+z", undo, {
      allowInInput: false,
      description: "Undo",
    }),
    registerShortcut("mod+shift+z mod+y", redo, {
      allowInInput: false,
      description: "Redo",
    }),
  ]
  return () => offs.forEach((off) => off())
}
