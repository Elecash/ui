<script setup lang="ts">
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/vue/dialog"
import { Field, FieldLabel } from "@ui-sdk/vue/field"
import { Input } from "@ui-sdk/vue/input"
import { shortcuts, useShortcut, useShortcutHint } from "@ui-sdk/vue/shortcuts"
import { onUnmounted, ref, useTemplateRef } from "vue"

const tasks = ref(["Renew the domain", "Reply to Ada"])
const open = ref(false)
const form = useTemplateRef<HTMLFormElement>("form")
const { text: submitKeys, ariaKeyshortcuts: submitAria } =
  useShortcutHint("mod+enter")

onUnmounted(() => shortcuts.setScope("tasks", false))

useShortcut("c", () => (open.value = true), {
  scope: "tasks",
  description: "New task",
})
useShortcut("mod+enter", () => form.value?.requestSubmit(), {
  layer: form,
  description: "Add the task",
})

function addTask(event: Event) {
  const data = new FormData(event.currentTarget as HTMLFormElement)
  tasks.value = [...tasks.value, String(data.get("title"))]
  open.value = false
}
</script>

<template>
  <div
    data-slot="todo"
    @focusin="shortcuts.setScope('tasks', true)"
    @focusout="shortcuts.setScope('tasks', false)"
  >
    <ul aria-label="Tasks" tabindex="0" data-slot="list">
      <li v-for="task in tasks" :key="task">{{ task }}</li>
    </ul>
    <button type="button" aria-keyshortcuts="C" @click="open = true">
      New Task
      <kbd aria-hidden="true" data-slot="kbd">C</kbd>
    </button>
    <Dialog v-model:open="open">
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>New task</DialogTitle>
        <form ref="form" data-slot="stack" @submit.prevent="addTask">
          <Field>
            <FieldLabel>Title</FieldLabel>
            <Input name="title" required placeholder="Book flights" />
          </Field>
          <Field>
            <FieldLabel>Notes</FieldLabel>
            <textarea name="notes" rows="3" />
          </Field>
          <div data-slot="row">
            <DialogClose>Cancel</DialogClose>
            <button
              data-variant="solid"
              type="submit"
              :aria-keyshortcuts="submitAria"
            >
              Add Task
              <kbd aria-hidden="true" data-slot="kbd">{{ submitKeys }}</kbd>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
