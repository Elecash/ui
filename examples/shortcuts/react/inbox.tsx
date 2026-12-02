import { shortcuts, useShortcut } from "@ui-sdk/react/shortcuts"
import { StarIcon } from "lucide-react"
import * as React from "react"

const mail = [
  { id: "ada", from: "Ada Okafor", subject: "Design review moved to Thursday" },
  { id: "billing", from: "Billing", subject: "Your March invoice is ready" },
  { id: "noor", from: "Noor Haddad", subject: "Photos from the offsite" },
  { id: "build", from: "Build bot", subject: "Deploy finished in 2m 14s" },
]

export function Example() {
  const [messages, setMessages] = React.useState(mail)
  const [active, setActive] = React.useState(0)
  const [starred, setStarred] = React.useState<string[]>([])
  const [help, setHelp] = React.useState(false)
  const current = messages[active]

  React.useEffect(() => () => shortcuts.setScope("inbox", false), [])

  const step = (by: number) =>
    setActive((index) =>
      Math.min(Math.max(index + by, 0), Math.max(messages.length - 1, 0))
    )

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
    () =>
      setStarred((ids) =>
        ids.includes(current.id)
          ? ids.filter((id) => id !== current.id)
          : [...ids, current.id]
      ),
    { scope: "inbox", when: () => !!current, description: "Star" }
  )
  useShortcut(
    "e",
    () => {
      setMessages((all) => all.filter((message) => message.id !== current.id))
      setActive((index) => Math.min(index, messages.length - 2))
    },
    { scope: "inbox", when: () => !!current, description: "Archive" }
  )
  useShortcut("?", () => setHelp((shown) => !shown), {
    scope: "inbox",
    description: "Show shortcuts",
  })

  return (
    <div data-slot="keymail">
      <div
        role="listbox"
        aria-label="Inbox"
        aria-activedescendant={current && `mail-${current.id}`}
        tabIndex={0}
        data-slot="keymail-list"
        onFocus={() => shortcuts.setScope("inbox", true)}
        onBlur={() => shortcuts.setScope("inbox", false)}
      >
        {messages.map((message, index) => (
          <div
            key={message.id}
            id={`mail-${message.id}`}
            role="option"
            aria-selected={index === active}
            data-slot="keymail-message"
            onClick={() => setActive(index)}
          >
            <strong>{message.from}</strong>
            <span>{message.subject}</span>
            {starred.includes(message.id) && <StarIcon aria-label="Starred" />}
          </div>
        ))}
        {messages.length === 0 && <p data-slot="hint">You're all caught up.</p>}
      </div>
      {help ? (
        <dl data-slot="keymail-help">
          {shortcuts
            .list()
            .filter((shortcut) => shortcut.scope === "inbox")
            .map((shortcut) => (
              <div key={shortcut.keys}>
                <dt>
                  <kbd data-slot="kbd">{shortcut.hint}</kbd>
                </dt>
                <dd>{shortcut.description}</dd>
              </div>
            ))}
        </dl>
      ) : (
        <p data-slot="hint">Click the inbox, then press ? for shortcuts.</p>
      )}
    </div>
  )
}
