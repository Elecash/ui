import { Component, DestroyRef, effect, inject, signal } from "@angular/core"
import {
  LucidePause,
  LucidePlay,
  LucideRotateCcw,
  LucideRotateCw,
  LucideVolume2,
  LucideVolumeX,
} from "@lucide/angular"
import { shortcuts, useShortcut } from "@ui-sdk/angular/shortcuts"

const length = 42 * 60 + 10

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

@Component({
  imports: [
    LucidePause,
    LucidePlay,
    LucideRotateCcw,
    LucideRotateCw,
    LucideVolume2,
    LucideVolumeX,
  ],
  template: `
    <div
      role="group"
      aria-label="Player"
      tabindex="0"
      data-slot="player"
      (focusin)="shortcuts.setScope('player', true)"
      (focusout)="leave($event)"
    >
      <strong>Shipping on Fridays</strong>
      <span data-slot="hint">The Changelog Hour, episode 12</span>
      <progress
        aria-label="Position"
        [value]="time()"
        [max]="length"
      ></progress>
      <div data-slot="row">
        <button
          type="button"
          data-size="sm"
          aria-label="Back 10 seconds"
          aria-keyshortcuts="J"
          (click)="seek(-10)"
        >
          <svg lucideRotateCcw></svg>
        </button>
        <button
          type="button"
          data-size="sm"
          [attr.aria-label]="playing() ? 'Pause' : 'Play'"
          aria-keyshortcuts="K"
          (click)="toggle()"
        >
          @if (playing()) {
            <svg lucidePause></svg>
          } @else {
            <svg lucidePlay></svg>
          }
        </button>
        <button
          type="button"
          data-size="sm"
          aria-label="Forward 10 seconds"
          aria-keyshortcuts="L"
          (click)="seek(10)"
        >
          <svg lucideRotateCw></svg>
        </button>
        <button
          type="button"
          data-size="sm"
          [attr.aria-label]="muted() ? 'Unmute' : 'Mute'"
          aria-keyshortcuts="M"
          (click)="mute()"
        >
          @if (muted()) {
            <svg lucideVolumeX></svg>
          } @else {
            <svg lucideVolume2></svg>
          }
        </button>
        <span data-slot="output"
          >{{ clock(time()) }} / {{ clock(length) }}</span
        >
      </div>
    </div>
  `,
})
class Example {
  readonly shortcuts = shortcuts

  readonly length = length

  readonly clock = clock

  readonly playing = signal(false)

  readonly muted = signal(false)

  readonly time = signal(754)

  constructor() {
    inject(DestroyRef).onDestroy(() => shortcuts.setScope("player", false))
    effect((onCleanup) => {
      if (!this.playing()) {
        return
      }
      const timer = setInterval(
        () => this.time.update((now) => Math.min(now + 1, length)),
        1000
      )
      onCleanup(() => clearInterval(timer))
    })
    useShortcut("k", () => this.toggle(), {
      scope: "player",
      description: "Play or pause",
    })
    useShortcut("j", () => this.seek(-10), {
      scope: "player",
      repeat: true,
      description: "Back 10 seconds",
    })
    useShortcut("l", () => this.seek(10), {
      scope: "player",
      repeat: true,
      description: "Forward 10 seconds",
    })
    useShortcut("m", () => this.mute(), {
      scope: "player",
      description: "Mute",
    })
  }

  toggle() {
    this.playing.update((now) => !now)
  }

  seek(by: number) {
    this.time.update((now) => Math.min(Math.max(now + by, 0), length))
  }

  mute() {
    this.muted.update((now) => !now)
  }

  leave(event: FocusEvent) {
    const player = event.currentTarget as HTMLElement
    if (!player.contains(event.relatedTarget as Node | null)) {
      shortcuts.setScope("player", false)
    }
  }
}

export { Example }
