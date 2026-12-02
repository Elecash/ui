import { shortcuts, useShortcut } from "@ui-sdk/solid/shortcuts"
import { createEffect, createSignal, onCleanup, Show } from "solid-js"

const length = 42 * 60 + 10

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

export function Example() {
  const [playing, setPlaying] = createSignal(false)
  const [muted, setMuted] = createSignal(false)
  const [time, setTime] = createSignal(754)

  onCleanup(() => shortcuts.setScope("player", false))
  createEffect(playing, (isPlaying) => {
    if (!isPlaying) {
      return
    }
    const timer = setInterval(() => {
      setTime((now) => Math.min(now + 1, length))
    }, 1000)
    return () => clearInterval(timer)
  })

  const toggle = () => {
    setPlaying((now) => !now)
  }
  const seek = (by: number) => {
    setTime((now) => Math.min(Math.max(now + by, 0), length))
  }
  const mute = () => {
    setMuted((now) => !now)
  }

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

  return (
    <div
      role="group"
      aria-label="Player"
      tabindex={0}
      data-slot="player"
      onFocusIn={() => shortcuts.setScope("player", true)}
      onFocusOut={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          shortcuts.setScope("player", false)
        }
      }}
    >
      <strong>Shipping on Fridays</strong>
      <span data-slot="hint">The Changelog Hour, episode 12</span>
      <progress aria-label="Position" value={time()} max={length} />
      <div data-slot="row">
        <button
          type="button"
          data-size="sm"
          aria-label="Back 10 seconds"
          aria-keyshortcuts="J"
          onClick={() => seek(-10)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
        <button
          type="button"
          data-size="sm"
          aria-label={playing() ? "Pause" : "Play"}
          aria-keyshortcuts="K"
          onClick={toggle}
        >
          <Show
            when={playing()}
            fallback={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
              </svg>
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="14" y="3" width="5" height="18" rx="1" />
              <rect x="5" y="3" width="5" height="18" rx="1" />
            </svg>
          </Show>
        </button>
        <button
          type="button"
          data-size="sm"
          aria-label="Forward 10 seconds"
          aria-keyshortcuts="L"
          onClick={() => seek(10)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
        </button>
        <button
          type="button"
          data-size="sm"
          aria-label={muted() ? "Unmute" : "Mute"}
          aria-keyshortcuts="M"
          onClick={mute}
        >
          <Show
            when={muted()}
            fallback={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
                <path d="M16 9a5 5 0 0 1 0 6" />
                <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />
              </svg>
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" />
              <path d="m16.5 14.5 5-5" />
              <path d="m16.5 9.5 5 5" />
            </svg>
          </Show>
        </button>
        <span data-slot="output">
          {clock(time())} / {clock(length)}
        </span>
      </div>
    </div>
  )
}
