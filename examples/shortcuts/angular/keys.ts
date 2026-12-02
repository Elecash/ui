import { Component, signal } from "@angular/core"
import { useShortcut, useShortcutHint } from "@ui-sdk/angular/shortcuts"

type History = { past: string[][]; tasks: string[]; future: string[][] }

@Component({
  template: `
    <div data-slot="stack">
      <div data-slot="controls">
        <button
          type="button"
          [attr.aria-keyshortcuts]="undoHint.ariaKeyshortcuts()"
          (click)="undo()"
        >
          Undo
          <kbd aria-hidden="true" data-slot="kbd">{{ undoHint.text() }}</kbd>
        </button>
        <button
          type="button"
          [attr.aria-keyshortcuts]="redoHint.ariaKeyshortcuts()"
          (click)="redo()"
        >
          Redo
          <kbd aria-hidden="true" data-slot="kbd">{{ redoHint.text() }}</kbd>
        </button>
      </div>
      <form data-slot="row" (submit)="add($event)">
        <input
          #field
          [value]="text()"
          aria-label="New task"
          placeholder="Add a task…"
          (input)="text.set(field.value)"
        />
        <button type="submit">Add Task</button>
      </form>
      <ul data-slot="list" aria-label="Tasks">
        @for (task of history().tasks; track $index) {
          <li>{{ task }}</li>
        }
      </ul>
    </div>
  `,
})
class Example {
  readonly text = signal("")

  readonly history = signal<History>({
    past: [],
    tasks: ["Book the flights"],
    future: [],
  })

  readonly undoHint = useShortcutHint("mod+z")

  readonly redoHint = useShortcutHint("mod+shift+z mod+y")

  constructor() {
    useShortcut("mod+z", () => this.undo(), {
      allowInInput: false,
      description: "Undo",
    })
    useShortcut("mod+shift+z mod+y", () => this.redo(), {
      allowInInput: false,
      description: "Redo",
    })
  }

  add(event: Event) {
    event.preventDefault()
    const task = this.text().trim()
    if (!task) {
      return
    }
    this.history.update(({ past, tasks }) => ({
      past: [...past, tasks],
      tasks: [...tasks, task],
      future: [],
    }))
    this.text.set("")
  }

  undo() {
    this.history.update((now) =>
      now.past.length
        ? {
            past: now.past.slice(0, -1),
            tasks: now.past.at(-1)!,
            future: [now.tasks, ...now.future],
          }
        : now
    )
  }

  redo() {
    this.history.update((now) =>
      now.future.length
        ? {
            past: [...now.past, now.tasks],
            tasks: now.future[0],
            future: now.future.slice(1),
          }
        : now
    )
  }
}

export { Example }
