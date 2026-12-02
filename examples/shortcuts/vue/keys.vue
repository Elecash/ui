<script setup lang="ts">
import { useShortcut, useShortcutHint } from "@ui-sdk/vue/shortcuts"
import { ref, shallowRef } from "vue"

type History = { past: string[][]; tasks: string[]; future: string[][] }

const text = ref("")
const history = shallowRef<History>({
  past: [],
  tasks: ["Book the flights"],
  future: [],
})

const add = () => {
  const task = text.value.trim()
  if (!task) {
    return
  }
  const { past, tasks } = history.value
  history.value = {
    past: [...past, tasks],
    tasks: [...tasks, task],
    future: [],
  }
  text.value = ""
}
const undo = () => {
  const { past, tasks, future } = history.value
  if (past.length) {
    history.value = {
      past: past.slice(0, -1),
      tasks: past.at(-1)!,
      future: [tasks, ...future],
    }
  }
}
const redo = () => {
  const { past, tasks, future } = history.value
  if (future.length) {
    history.value = {
      past: [...past, tasks],
      tasks: future[0],
      future: future.slice(1),
    }
  }
}

useShortcut("mod+z", undo, { allowInInput: false, description: "Undo" })
useShortcut("mod+shift+z mod+y", redo, {
  allowInInput: false,
  description: "Redo",
})
const { text: undoKeys, ariaKeyshortcuts: undoAria } = useShortcutHint("mod+z")
const { text: redoKeys, ariaKeyshortcuts: redoAria } =
  useShortcutHint("mod+shift+z mod+y")
</script>

<template>
  <div data-slot="stack">
    <div data-slot="controls">
      <button type="button" :aria-keyshortcuts="undoAria" @click="undo">
        Undo
        <kbd aria-hidden="true" data-slot="kbd">{{ undoKeys }}</kbd>
      </button>
      <button type="button" :aria-keyshortcuts="redoAria" @click="redo">
        Redo
        <kbd aria-hidden="true" data-slot="kbd">{{ redoKeys }}</kbd>
      </button>
    </div>
    <form data-slot="row" @submit.prevent="add">
      <input v-model="text" aria-label="New task" placeholder="Add a task…" />
      <button type="submit">Add Task</button>
    </form>
    <ul data-slot="list" aria-label="Tasks">
      <li v-for="(task, index) in history.tasks" :key="index">{{ task }}</li>
    </ul>
  </div>
</template>
