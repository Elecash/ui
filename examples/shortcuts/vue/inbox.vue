<script setup lang="ts">
import { StarIcon } from "@lucide/vue"
import { shortcuts, useShortcut } from "@ui-sdk/vue/shortcuts"
import { computed, onUnmounted, ref } from "vue"

const mail = [
  { id: "ada", from: "Ada Okafor", subject: "Design review moved to Thursday" },
  { id: "billing", from: "Billing", subject: "Your March invoice is ready" },
  { id: "noor", from: "Noor Haddad", subject: "Photos from the offsite" },
  { id: "build", from: "Build bot", subject: "Deploy finished in 2m 14s" },
]

const messages = ref(mail)
const active = ref(0)
const starred = ref<string[]>([])
const help = ref(false)
const current = computed(() => messages.value[active.value])

onUnmounted(() => shortcuts.setScope("inbox", false))

const step = (by: number) =>
  (active.value = Math.min(
    Math.max(active.value + by, 0),
    Math.max(messages.value.length - 1, 0)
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
  () => {
    const { id } = current.value
    starred.value = starred.value.includes(id)
      ? starred.value.filter((starredId) => starredId !== id)
      : [...starred.value, id]
  },
  { scope: "inbox", when: () => !!current.value, description: "Star" }
)
useShortcut(
  "e",
  () => {
    const { id } = current.value
    messages.value = messages.value.filter((message) => message.id !== id)
    active.value = Math.min(active.value, messages.value.length - 1)
  },
  { scope: "inbox", when: () => !!current.value, description: "Archive" }
)
useShortcut("?", () => (help.value = !help.value), {
  scope: "inbox",
  description: "Show shortcuts",
})
</script>

<template>
  <div data-slot="keymail">
    <div
      role="listbox"
      aria-label="Inbox"
      :aria-activedescendant="current && `mail-${current.id}`"
      tabindex="0"
      data-slot="keymail-list"
      @focus="shortcuts.setScope('inbox', true)"
      @blur="shortcuts.setScope('inbox', false)"
    >
      <div
        v-for="(message, index) in messages"
        :id="`mail-${message.id}`"
        :key="message.id"
        role="option"
        :aria-selected="index === active"
        data-slot="keymail-message"
        @click="active = index"
      >
        <strong>{{ message.from }}</strong>
        <span>{{ message.subject }}</span>
        <StarIcon v-if="starred.includes(message.id)" aria-label="Starred" />
      </div>
      <p v-if="messages.length === 0" data-slot="hint">You're all caught up.</p>
    </div>
    <dl v-if="help" data-slot="keymail-help">
      <div
        v-for="shortcut in shortcuts
          .list()
          .filter((shortcut) => shortcut.scope === 'inbox')"
        :key="shortcut.keys"
      >
        <dt>
          <kbd data-slot="kbd">{{ shortcut.hint }}</kbd>
        </dt>
        <dd>{{ shortcut.description }}</dd>
      </div>
    </dl>
    <p v-else data-slot="hint">Click the inbox, then press ? for shortcuts.</p>
  </div>
</template>
