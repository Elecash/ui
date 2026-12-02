import { shortcuts, useShortcut } from "@ui-sdk/solid/shortcuts"
import { createSignal, For, onCleanup, Show } from "solid-js"

const mail = [
  { id: "ada", from: "Ada Okafor", subject: "Design review moved to Thursday" },
  { id: "billing", from: "Billing", subject: "Your March invoice is ready" },
  { id: "noor", from: "Noor Haddad", subject: "Photos from the offsite" },
  { id: "build", from: "Build bot", subject: "Deploy finished in 2m 14s" },
]

export function Example() {
  const [messages, setMessages] = createSignal(mail)
  const [active, setActive] = createSignal(0)
  const [starred, setStarred] = createSignal<string[]>([])
  const [help, setHelp] = createSignal(false)
  const current = () => messages()[active()]

  onCleanup(() => shortcuts.setScope("inbox", false))

  const step = (by: number) => {
    setActive((index) =>
      Math.min(Math.max(index + by, 0), Math.max(messages().length - 1, 0))
    )
  }

  useShortcut("j", () => step(1), {
    scope: "inbox",
    repeat: true,
    description: "Next message",
  })
  useShortcut("k", () => step(-1), {
    scope: "inbox",
    repeat: true,
    description: "Previous message",
  })
  useShortcut(
    "s",
    () => {
      const { id } = current()
      setStarred((ids) =>
        ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]
      )
    },
    { scope: "inbox", when: () => !!current(), description: "Star" }
  )
  useShortcut(
    "e",
    () => {
      const { id } = current()
      const last = messages().length - 2
      setMessages((all) => all.filter((message) => message.id !== id))
      setActive((index) => Math.min(index, last))
    },
    { scope: "inbox", when: () => !!current(), description: "Archive" }
  )
  useShortcut(
    "?",
    () => {
      setHelp((shown) => !shown)
    },
    { scope: "inbox", description: "Show shortcuts" }
  )

  return (
    <div data-slot="keymail">
      <div
        role="listbox"
        aria-label="Inbox"
        aria-activedescendant={current() && `mail-${current().id}`}
        tabindex={0}
        data-slot="keymail-list"
        onFocus={() => shortcuts.setScope("inbox", true)}
        onBlur={() => shortcuts.setScope("inbox", false)}
      >
        <For
          each={messages()}
          fallback={<p data-slot="hint">You're all caught up.</p>}
        >
          {(message, index) => (
            <div
              id={`mail-${message.id}`}
              role="option"
              aria-selected={index() === active() ? "true" : "false"}
              data-slot="keymail-message"
              onClick={() => setActive(index())}
            >
              <strong>{message.from}</strong>
              <span>{message.subject}</span>
              <Show when={starred().includes(message.id)}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-label="Starred"
                >
                  <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
                </svg>
              </Show>
            </div>
          )}
        </For>
      </div>
      <Show
        when={help()}
        fallback={
          <p data-slot="hint">Click the inbox, then press ? for shortcuts.</p>
        }
      >
        <dl data-slot="keymail-help">
          <For
            each={shortcuts
              .list()
              .filter((shortcut) => shortcut.scope === "inbox")}
          >
            {(shortcut) => (
              <div>
                <dt>
                  <kbd data-slot="kbd">{shortcut.hint}</kbd>
                </dt>
                <dd>{shortcut.description}</dd>
              </div>
            )}
          </For>
        </dl>
      </Show>
    </div>
  )
}
