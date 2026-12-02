import { Component, computed, DestroyRef, inject, signal } from "@angular/core"
import { LucideStar } from "@lucide/angular"
import { shortcuts, useShortcut } from "@ui-sdk/angular/shortcuts"

const mail = [
  { id: "ada", from: "Ada Okafor", subject: "Design review moved to Thursday" },
  { id: "billing", from: "Billing", subject: "Your March invoice is ready" },
  { id: "noor", from: "Noor Haddad", subject: "Photos from the offsite" },
  { id: "build", from: "Build bot", subject: "Deploy finished in 2m 14s" },
]

@Component({
  imports: [LucideStar],
  template: `
    <div data-slot="keymail">
      <div
        role="listbox"
        aria-label="Inbox"
        [attr.aria-activedescendant]="current() ? 'mail-' + current().id : null"
        tabindex="0"
        data-slot="keymail-list"
        (focus)="shortcuts.setScope('inbox', true)"
        (blur)="shortcuts.setScope('inbox', false)"
      >
        @for (message of messages(); track message.id) {
          <div
            [id]="'mail-' + message.id"
            role="option"
            [attr.aria-selected]="$index === active()"
            data-slot="keymail-message"
            (click)="active.set($index)"
          >
            <strong>{{ message.from }}</strong>
            <span>{{ message.subject }}</span>
            @if (starred().includes(message.id)) {
              <svg lucideStar title="Starred"></svg>
            }
          </div>
        }
        @if (messages().length === 0) {
          <p data-slot="hint">You're all caught up.</p>
        }
      </div>
      @if (help()) {
        <dl data-slot="keymail-help">
          @for (shortcut of inboxShortcuts(); track shortcut.keys) {
            <div>
              <dt>
                <kbd data-slot="kbd">{{ shortcut.hint }}</kbd>
              </dt>
              <dd>{{ shortcut.description }}</dd>
            </div>
          }
        </dl>
      } @else {
        <p data-slot="hint">Click the inbox, then press ? for shortcuts.</p>
      }
    </div>
  `,
})
class Example {
  readonly shortcuts = shortcuts

  readonly messages = signal(mail)

  readonly active = signal(0)

  readonly starred = signal<string[]>([])

  readonly help = signal(false)

  readonly current = computed(() => this.messages()[this.active()])

  readonly inboxShortcuts = computed(() =>
    shortcuts.list().filter((shortcut) => shortcut.scope === "inbox")
  )

  constructor() {
    inject(DestroyRef).onDestroy(() => shortcuts.setScope("inbox", false))
    useShortcut("j", () => this.step(1), {
      scope: "inbox",
      repeat: true,
      description: "Next message",
    })
    useShortcut("k", () => this.step(-1), {
      scope: "inbox",
      repeat: true,
      description: "Previous message",
    })
    useShortcut("s", () => this.star(), {
      scope: "inbox",
      when: () => !!this.current(),
      description: "Star",
    })
    useShortcut("e", () => this.archive(), {
      scope: "inbox",
      when: () => !!this.current(),
      description: "Archive",
    })
    useShortcut("?", () => this.help.update((shown) => !shown), {
      scope: "inbox",
      description: "Show shortcuts",
    })
  }

  step(by: number) {
    this.active.update((index) =>
      Math.min(Math.max(index + by, 0), Math.max(this.messages().length - 1, 0))
    )
  }

  star() {
    const { id } = this.current()
    this.starred.update((ids) =>
      ids.includes(id) ? ids.filter((starred) => starred !== id) : [...ids, id]
    )
  }

  archive() {
    const { id } = this.current()
    this.messages.update((all) => all.filter((message) => message.id !== id))
    this.active.update((index) => Math.min(index, this.messages().length - 1))
  }
}

export { Example }
