import { registerShortcut, shortcuts } from "@ui-sdk/web"
import { createElement, Star } from "lucide"

const mail = [
  { id: "ada", from: "Ada Okafor", subject: "Design review moved to Thursday" },
  { id: "billing", from: "Billing", subject: "Your March invoice is ready" },
  { id: "noor", from: "Noor Haddad", subject: "Photos from the offsite" },
  { id: "build", from: "Build bot", subject: "Deploy finished in 2m 14s" },
]

const star = createElement(Star, { "aria-label": "Starred" }).outerHTML

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <div data-slot="keymail">
      <div role="listbox" aria-label="Inbox" tabindex="0" data-slot="keymail-list"></div>
      <p data-slot="hint">Click the inbox, then press ? for shortcuts.</p>
    </div>
  `
  const list = root.querySelector<HTMLElement>('[role="listbox"]')!
  let messages = mail
  let active = 0
  let starred: string[] = []
  let help = false

  const render = () => {
    const current = messages[active]
    if (current) {
      list.setAttribute("aria-activedescendant", `mail-${current.id}`)
    } else {
      list.removeAttribute("aria-activedescendant")
    }
    list.innerHTML = messages.length
      ? messages
          .map(
            (message, index) => `
              <div id="mail-${message.id}" role="option" aria-selected="${index === active}" data-slot="keymail-message">
                <strong>${message.from}</strong>
                <span>${message.subject}</span>
                ${starred.includes(message.id) ? star : ""}
              </div>
            `
          )
          .join("")
      : `<p data-slot="hint">You're all caught up.</p>`
    list.nextElementSibling!.outerHTML = help
      ? `
        <dl data-slot="keymail-help">
          ${shortcuts
            .list()
            .filter((shortcut) => shortcut.scope === "inbox")
            .map(
              (shortcut) => `
                <div>
                  <dt><kbd data-slot="kbd">${shortcut.hint}</kbd></dt>
                  <dd>${shortcut.description}</dd>
                </div>
              `
            )
            .join("")}
        </dl>
      `
      : `<p data-slot="hint">Click the inbox, then press ? for shortcuts.</p>`
  }
  render()

  const step = (by: number) => {
    active = Math.min(
      Math.max(active + by, 0),
      Math.max(messages.length - 1, 0)
    )
    render()
  }
  list.addEventListener("focus", () => shortcuts.setScope("inbox", true))
  list.addEventListener("blur", () => shortcuts.setScope("inbox", false))
  list.addEventListener("click", (event) => {
    const option = (event.target as Element).closest('[role="option"]')
    if (option) {
      active = [...list.children].indexOf(option)
      render()
    }
  })

  const offs = [
    registerShortcut("j", () => step(1), {
      scope: "inbox",
      repeat: true,
      description: "Next message",
    }),
    registerShortcut("k", () => step(-1), {
      scope: "inbox",
      repeat: true,
      description: "Previous message",
    }),
    registerShortcut(
      "s",
      () => {
        const { id } = messages[active]
        starred = starred.includes(id)
          ? starred.filter((starredId) => starredId !== id)
          : [...starred, id]
        render()
      },
      { scope: "inbox", when: () => !!messages[active], description: "Star" }
    ),
    registerShortcut(
      "e",
      () => {
        const { id } = messages[active]
        messages = messages.filter((message) => message.id !== id)
        active = Math.min(active, messages.length - 1)
        render()
      },
      { scope: "inbox", when: () => !!messages[active], description: "Archive" }
    ),
    registerShortcut(
      "?",
      () => {
        help = !help
        render()
      },
      { scope: "inbox", description: "Show shortcuts" }
    ),
  ]
  return () => {
    offs.forEach((off) => off())
    shortcuts.setScope("inbox", false)
  }
}
