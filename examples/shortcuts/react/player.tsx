import { shortcuts, useShortcut } from "@ui-sdk/react/shortcuts"
import {
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  RotateCwIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react"
import * as React from "react"

const length = 42 * 60 + 10

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

export function Example() {
  const [playing, setPlaying] = React.useState(false)
  const [muted, setMuted] = React.useState(false)
  const [time, setTime] = React.useState(754)

  React.useEffect(() => () => shortcuts.setScope("player", false), [])
  React.useEffect(() => {
    if (!playing) {
      return
    }
    const timer = setInterval(
      () => setTime((now) => Math.min(now + 1, length)),
      1000
    )
    return () => clearInterval(timer)
  }, [playing])

  const toggle = () => setPlaying((now) => !now)
  const seek = (by: number) =>
    setTime((now) => Math.min(Math.max(now + by, 0), length))
  const mute = () => setMuted((now) => !now)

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
      tabIndex={0}
      data-slot="player"
      onFocus={() => shortcuts.setScope("player", true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          shortcuts.setScope("player", false)
        }
      }}
    >
      <strong>Shipping on Fridays</strong>
      <span data-slot="hint">The Changelog Hour, episode 12</span>
      <progress aria-label="Position" value={time} max={length} />
      <div data-slot="row">
        <button
          type="button"
          data-size="sm"
          aria-label="Back 10 seconds"
          aria-keyshortcuts="J"
          onClick={() => seek(-10)}
        >
          <RotateCcwIcon aria-hidden="true" />
        </button>
        <button
          type="button"
          data-size="sm"
          aria-label={playing ? "Pause" : "Play"}
          aria-keyshortcuts="K"
          onClick={toggle}
        >
          {playing ? (
            <PauseIcon aria-hidden="true" />
          ) : (
            <PlayIcon aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          data-size="sm"
          aria-label="Forward 10 seconds"
          aria-keyshortcuts="L"
          onClick={() => seek(10)}
        >
          <RotateCwIcon aria-hidden="true" />
        </button>
        <button
          type="button"
          data-size="sm"
          aria-label={muted ? "Unmute" : "Mute"}
          aria-keyshortcuts="M"
          onClick={mute}
        >
          {muted ? (
            <VolumeXIcon aria-hidden="true" />
          ) : (
            <Volume2Icon aria-hidden="true" />
          )}
        </button>
        <span data-slot="output">
          {clock(time)} / {clock(length)}
        </span>
      </div>
    </div>
  )
}
