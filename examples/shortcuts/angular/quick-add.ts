import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from "@angular/core"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/angular/dialog"
import { Field, FieldLabel } from "@ui-sdk/angular/field"
import { Input } from "@ui-sdk/angular/input"
import {
  shortcuts,
  useShortcut,
  useShortcutHint,
} from "@ui-sdk/angular/shortcuts"

@Component({
  imports: [
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogTitle,
    Field,
    FieldLabel,
    Input,
  ],
  template: `
    <div
      data-slot="todo"
      (focusin)="shortcuts.setScope('tasks', true)"
      (focusout)="shortcuts.setScope('tasks', false)"
    >
      <ul aria-label="Tasks" tabindex="0" data-slot="list">
        @for (task of tasks(); track task) {
          <li>{{ task }}</li>
        }
      </ul>
      <button type="button" aria-keyshortcuts="C" (click)="open.set(true)">
        New Task
        <kbd aria-hidden="true" data-slot="kbd">C</kbd>
      </button>
      <ng-container uiDialog [(open)]="open">
        <div *uiDialogBackdrop></div>
        <div *uiDialogContent>
          <h2 uiDialogTitle>New task</h2>
          <form #form data-slot="stack" (submit)="add($event)">
            <div uiField>
              <label uiFieldLabel>Title</label>
              <input uiInput name="title" required placeholder="Book flights" />
            </div>
            <div uiField>
              <label uiFieldLabel>Notes</label>
              <textarea name="notes" rows="3"></textarea>
            </div>
            <div data-slot="row">
              <button uiDialogClose>Cancel</button>
              <button
                data-variant="solid"
                type="submit"
                [attr.aria-keyshortcuts]="submitHint.ariaKeyshortcuts()"
              >
                Add Task
                <kbd aria-hidden="true" data-slot="kbd">{{
                  submitHint.text()
                }}</kbd>
              </button>
            </div>
          </form>
        </div>
      </ng-container>
    </div>
  `,
})
class Example {
  readonly shortcuts = shortcuts

  readonly tasks = signal(["Renew the domain", "Reply to Ada"])

  readonly open = signal(false)

  readonly form = viewChild<ElementRef<HTMLFormElement>>("form")

  readonly submitHint = useShortcutHint("mod+enter")

  constructor() {
    inject(DestroyRef).onDestroy(() => shortcuts.setScope("tasks", false))
    useShortcut("c", () => this.open.set(true), {
      scope: "tasks",
      description: "New task",
    })
    useShortcut("mod+enter", () => this.form()?.nativeElement.requestSubmit(), {
      layer: () => this.form()?.nativeElement,
      description: "Add the task",
    })
  }

  add(event: SubmitEvent) {
    event.preventDefault()
    const data = new FormData(event.target as HTMLFormElement)
    this.tasks.update((all) => [...all, String(data.get("title"))])
    this.open.set(false)
  }
}

export { Example }
