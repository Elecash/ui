import { registerShortcut, shortcuts } from "@ui-sdk/web"
import {
  createElement,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide"

const length = 42 * 60 + 10

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <div role="group" aria-label="Player" tabindex="0" data-slot="player">
      <strong>Shipping on Fridays</strong>
      <span data-slot="hint">The Changelog Hour, episode 12</span>
      <progress aria-label="Position" max="${length}"></progress>
      <div data-slot="row">
        <button type="button" data-size="sm" aria-label="Back 10 seconds" aria-keyshortcuts="J">${createElement(RotateCcw, { "aria-hidden": "true" }).outerHTML}</button>
        <button type="button" data-size="sm" aria-keyshortcuts="K"></button>
        <button type="button" data-size="sm" aria-label="Forward 10 seconds" aria-keyshortcuts="L">${createElement(RotateCw, { "aria-hidden": "true" }).outerHTML}</button>
        <button type="button" data-size="sm" aria-keyshortcuts="M"></button>
        <span data-slot="output"></span>
      </div>
    </div>
  `
  const player = root.querySelector<HTMLElement>('[data-slot="player"]')!
  const progress = root.querySelector("progress")!
  const output = root.querySelector('[data-slot="output"]')!
  const [backButton, playButton, forwardButton, muteButton] =
    root.querySelectorAll("button")
  let playing = false
  let muted = false
  let time = 754
  let timer: ReturnType<typeof setInterval> | undefined

  const render = () => {
    progress.value = time
    output.textContent = `${clock(time)} / ${clock(length)}`
    playButton.setAttribute("aria-label", playing ? "Pause" : "Play")
    playButton.replaceChildren(
      createElement(playing ? Pause : Play, { "aria-hidden": "true" })
    )
    muteButton.setAttribute("aria-label", muted ? "Unmute" : "Mute")
    muteButton.replaceChildren(
      createElement(muted ? VolumeX : Volume2, { "aria-hidden": "true" })
    )
  }
  render()

  const toggle = () => {
    playing = !playing
    clearInterval(timer)
    if (playing) {
      timer = setInterval(() => {
        time = Math.min(time + 1, length)
        render()
      }, 1000)
    }
    render()
  }
  const seek = (by: number) => {
    time = Math.min(Math.max(time + by, 0), length)
    render()
  }
  const mute = () => {
    muted = !muted
    render()
  }
  player.addEventListener("focusin", () => shortcuts.setScope("player", true))
  player.addEventListener("focusout", (event) => {
    if (!player.contains(event.relatedTarget as Node | null)) {
      shortcuts.setScope("player", false)
    }
  })
  backButton.addEventListener("click", () => seek(-10))
  playButton.addEventListener("click", toggle)
  forwardButton.addEventListener("click", () => seek(10))
  muteButton.addEventListener("click", mute)

  const offs = [
    registerShortcut("k", toggle, {
      scope: "player",
      description: "Play or pause",
    }),
    registerShortcut("j", () => seek(-10), {
      scope: "player",
      repeat: true,
      description: "Back 10 seconds",
    }),
    registerShortcut("l", () => seek(10), {
      scope: "player",
      repeat: true,
      description: "Forward 10 seconds",
    }),
    registerShortcut("m", mute, { scope: "player", description: "Mute" }),
  ]
  return () => {
    offs.forEach((off) => off())
    clearInterval(timer)
    shortcuts.setScope("player", false)
  }
}
