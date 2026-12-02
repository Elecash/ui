<script lang="ts">
  import {
    PauseIcon,
    PlayIcon,
    RotateCcwIcon,
    RotateCwIcon,
    Volume2Icon,
    VolumeXIcon,
  } from "@lucide/svelte"
  import { shortcuts, useShortcut } from "@ui-sdk/svelte/shortcuts"

  const length = 42 * 60 + 10

  const clock = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

  let playing = $state(false)
  let muted = $state(false)
  let time = $state(754)

  $effect(() => () => shortcuts.setScope("player", false))
  $effect(() => {
    if (!playing) {
      return
    }
    const timer = setInterval(() => (time = Math.min(time + 1, length)), 1000)
    return () => clearInterval(timer)
  })

  const toggle = () => (playing = !playing)
  const seek = (by: number) => (time = Math.min(Math.max(time + by, 0), length))
  const mute = () => (muted = !muted)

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
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  role="group"
  aria-label="Player"
  tabindex="0"
  data-slot="player"
  onfocusin={() => shortcuts.setScope("player", true)}
  onfocusout={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      shortcuts.setScope("player", false)
    }
  }}
>
  <strong>Shipping on Fridays</strong>
  <span data-slot="hint">The Changelog Hour, episode 12</span>
  <progress aria-label="Position" value={time} max={length}></progress>
  <div data-slot="row">
    <button
      type="button"
      data-size="sm"
      aria-label="Back 10 seconds"
      aria-keyshortcuts="J"
      onclick={() => seek(-10)}
    >
      <RotateCcwIcon aria-hidden="true" />
    </button>
    <button
      type="button"
      data-size="sm"
      aria-label={playing ? "Pause" : "Play"}
      aria-keyshortcuts="K"
      onclick={toggle}
    >
      {#if playing}
        <PauseIcon aria-hidden="true" />
      {:else}
        <PlayIcon aria-hidden="true" />
      {/if}
    </button>
    <button
      type="button"
      data-size="sm"
      aria-label="Forward 10 seconds"
      aria-keyshortcuts="L"
      onclick={() => seek(10)}
    >
      <RotateCwIcon aria-hidden="true" />
    </button>
    <button
      type="button"
      data-size="sm"
      aria-label={muted ? "Unmute" : "Mute"}
      aria-keyshortcuts="M"
      onclick={mute}
    >
      {#if muted}
        <VolumeXIcon aria-hidden="true" />
      {:else}
        <Volume2Icon aria-hidden="true" />
      {/if}
    </button>
    <span data-slot="output">{clock(time)} / {clock(length)}</span>
  </div>
</div>
