<script setup lang="ts">
import {
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  RotateCwIcon,
  Volume2Icon,
  VolumeXIcon,
} from "@lucide/vue"
import { shortcuts, useShortcut } from "@ui-sdk/vue/shortcuts"
import { onUnmounted, onWatcherCleanup, ref, watch } from "vue"

const length = 42 * 60 + 10

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

const playing = ref(false)
const muted = ref(false)
const time = ref(754)

onUnmounted(() => shortcuts.setScope("player", false))
watch(playing, (isPlaying) => {
  if (!isPlaying) {
    return
  }
  const timer = setInterval(
    () => (time.value = Math.min(time.value + 1, length)),
    1000
  )
  onWatcherCleanup(() => clearInterval(timer))
})

const toggle = () => (playing.value = !playing.value)
const seek = (by: number) =>
  (time.value = Math.min(Math.max(time.value + by, 0), length))
const mute = () => (muted.value = !muted.value)

useShortcut("k", toggle, { scope: "player", description: "Play or pause" })
useShortcut("j", () => seek(-10), {
  scope: "player",
  repeat: true,
  description: "Back 10 seconds",
})
useShortcut("l", () => seek(10), {
  scope: "player",
  repeat: true,
  description: "Forward 10 seconds",
})
useShortcut("m", mute, { scope: "player", description: "Mute" })

function leave(event: FocusEvent) {
  const player = event.currentTarget as HTMLElement
  if (!player.contains(event.relatedTarget as Node | null)) {
    shortcuts.setScope("player", false)
  }
}
</script>

<template>
  <div
    role="group"
    aria-label="Player"
    tabindex="0"
    data-slot="player"
    @focusin="shortcuts.setScope('player', true)"
    @focusout="leave"
  >
    <strong>Shipping on Fridays</strong>
    <span data-slot="hint">The Changelog Hour, episode 12</span>
    <progress aria-label="Position" :value="time" :max="length" />
    <div data-slot="row">
      <button
        type="button"
        data-size="sm"
        aria-label="Back 10 seconds"
        aria-keyshortcuts="J"
        @click="seek(-10)"
      >
        <RotateCcwIcon aria-hidden="true" />
      </button>
      <button
        type="button"
        data-size="sm"
        :aria-label="playing ? 'Pause' : 'Play'"
        aria-keyshortcuts="K"
        @click="toggle"
      >
        <PauseIcon v-if="playing" aria-hidden="true" />
        <PlayIcon v-else aria-hidden="true" />
      </button>
      <button
        type="button"
        data-size="sm"
        aria-label="Forward 10 seconds"
        aria-keyshortcuts="L"
        @click="seek(10)"
      >
        <RotateCwIcon aria-hidden="true" />
      </button>
      <button
        type="button"
        data-size="sm"
        :aria-label="muted ? 'Unmute' : 'Mute'"
        aria-keyshortcuts="M"
        @click="mute"
      >
        <VolumeXIcon v-if="muted" aria-hidden="true" />
        <Volume2Icon v-else aria-hidden="true" />
      </button>
      <span data-slot="output">{{ clock(time) }} / {{ clock(length) }}</span>
    </div>
  </div>
</template>
