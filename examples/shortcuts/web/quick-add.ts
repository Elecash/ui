import "@ui-sdk/web/dialog"
import "@ui-sdk/web/field"
import "@ui-sdk/web/input"
import {
  ariaKeyshortcuts,
  formatShortcut,
  registerShortcut,
  shortcuts,
} from "@ui-sdk/web"

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <div data-slot="todo">
      <ul aria-label="Tasks" tabindex="0" data-slot="list">
        <li>Renew the domain</li>
        <li>Reply to Ada</li>
      </ul>
      <button type="button" aria-keyshortcuts="C">New Task <kbd aria-hidden="true" data-slot="kbd">C</kbd></button>
      <ui-dialog>
        <ui-dialog-backdrop hidden></ui-dialog-backdrop>
        <ui-dialog-content hidden>
          <ui-dialog-title>New task</ui-dialog-title>
          <form data-slot="stack">
            <ui-field>
              <ui-field-label>Title</ui-field-label>
              <ui-input>
                <input name="title" required placeholder="Book flights" />
              </ui-input>
            </ui-field>
            <ui-field>
              <ui-field-label>Notes</ui-field-label>
              <textarea name="notes" rows="3"></textarea>
            </ui-field>
            <div data-slot="row">
              <ui-dialog-close>
                <button type="button">Cancel</button>
              </ui-dialog-close>
              <button data-variant="solid" type="submit" aria-keyshortcuts="${ariaKeyshortcuts("mod+enter")}">Add Task <kbd aria-hidden="true" data-slot="kbd">${formatShortcut("mod+enter")}</kbd></button>
            </div>
          </form>
        </ui-dialog-content>
      </ui-dialog>
    </div>
  `
  const todo = root.querySelector<HTMLElement>('[data-slot="todo"]')!
  const list = root.querySelector("ul")!
  const dialog = root.querySelector("ui-dialog")!
  const form = root.querySelector("form")!
  const open = () => {
    form.reset()
    dialog.open = true
  }
  todo.addEventListener("focusin", () => shortcuts.setScope("tasks", true))
  todo.addEventListener("focusout", () => shortcuts.setScope("tasks", false))
  root.querySelector('[aria-keyshortcuts="C"]')!.addEventListener("click", open)
  form.addEventListener("submit", (event) => {
    event.preventDefault()
    const task = document.createElement("li")
    task.textContent = String(new FormData(form).get("title"))
    list.append(task)
    dialog.open = false
  })

  const offs = [
    registerShortcut("c", open, { scope: "tasks", description: "New task" }),
    registerShortcut("mod+enter", () => form.requestSubmit(), {
      layer: form,
      description: "Add the task",
    }),
  ]
  return () => {
    offs.forEach((off) => off())
    shortcuts.setScope("tasks", false)
  }
}
