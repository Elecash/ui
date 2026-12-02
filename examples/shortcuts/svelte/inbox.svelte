<script lang="ts">
  import { StarIcon } from "@lucide/svelte"
  import { shortcuts, useShortcut } from "@ui-sdk/svelte/shortcuts"

  const mail = [
    {
      id: "ada",
      from: "Ada Okafor",
      subject: "Design review moved to Thursday",
    },
    { id: "billing", from: "Billing", subject: "Your March invoice is ready" },
    { id: "noor", from: "Noor Haddad", subject: "Photos from the offsite" },
    { id: "build", from: "Build bot", subject: "Deploy finished in 2m 14s" },
  ]

  let messages = $state.raw(mail)
  let active = $state(0)
  let starred = $state.raw<string[]>([])
  let help = $state(false)
  const current = $derived(messages[active])

  $effect(() => () => shortcuts.setScope("inbox", false))

  const step = (by: number) =>
    (active = Math.min(
      Math.max(active + by, 0),
      Math.max(messages.length - 1, 0)
    ))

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
      (starred = starred.includes(current.id)
        ? starred.filter((id) => id !== current.id)
        : [...starred, current.id]),
    { scope: "inbox", when: () => !!current, description: "Star" }
  )
  useShortcut(
    "e",
    () => {
      messages = messages.filter((message) => message.id !== current.id)
      active = Math.min(active, messages.length - 1)
    },
    { scope: "inbox", when: () => !!current, description: "Archive" }
  )
  useShortcut("?", () => (help = !help), {
    scope: "inbox",
    description: "Show shortcuts",
  })
</script>

<div data-slot="keymail">
  <div
    role="listbox"
    aria-label="Inbox"
    aria-activedescendant={current && `mail-${current.id}`}
    tabindex="0"
    data-slot="keymail-list"
    onfocus={() => shortcuts.setScope("inbox", true)}
    onblur={() => shortcuts.setScope("inbox", false)}
  >
    {#each messages as message, index (message.id)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
      <div
        id={`mail-${message.id}`}
        role="option"
        aria-selected={index === active}
        data-slot="keymail-message"
        onclick={() => (active = index)}
      >
        <strong>{message.from}</strong>
        <span>{message.subject}</span>
        {#if starred.includes(message.id)}
          <StarIcon aria-label="Starred" />
        {/if}
      </div>
    {/each}
    {#if messages.length === 0}
      <p data-slot="hint">You're all caught up.</p>
    {/if}
  </div>
  {#if help}
    <dl data-slot="keymail-help">
      {#each shortcuts
        .list()
        .filter((shortcut) => shortcut.scope === "inbox") as shortcut (shortcut.keys)}
        <div>
          <dt>
            <kbd data-slot="kbd">{shortcut.hint}</kbd>
          </dt>
          <dd>{shortcut.description}</dd>
        </div>
      {/each}
    </dl>
  {:else}
    <p data-slot="hint">Click the inbox, then press ? for shortcuts.</p>
  {/if}
</div>
