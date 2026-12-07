import * as React from "react"
import {
  bindDrag,
  createChange,
  definePrimitive,
  dragThreshold,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { SpeakerIcon } from "lucide-react"

const sweep = 270

type DialState = { volume: number }

const clamp = (volume: number) => Math.min(100, Math.max(0, volume))

const angleTo = (el: HTMLElement, x: number, y: number) => {
  const box = el.getBoundingClientRect()
  const dx = x - box.left - box.width / 2
  const dy = y - box.top - box.height / 2
  return Math.hypot(dx, dy) < 12 ? null : (Math.atan2(dy, dx) * 180) / Math.PI
}

const volumeDial = definePrimitive({
  name: "volume-dial",
  state: (): DialState => ({ volume: 40 }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())
    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        const from = store.get().volume
        let level = from
        let last = angleTo(el, event.clientX, event.clientY)
        stop?.()
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x, y, event }) => {
            const angle = angleTo(el, x, y)
            if (angle !== null && last !== null) {
              const turn = ((angle - last + 540) % 360) - 180
              level = clamp(level + (turn / sweep) * 100)
              change("volume", Math.round(level), { reason: "drag", event })
            }
            last = angle
          },
          onEnd: (end, canceled) => {
            stop = undefined
            if (canceled) {
              change("volume", from, { reason: "cancel", event: end })
            }
          },
        })
      },
      keydown(event: KeyboardEvent) {
        const by = {
          ArrowLeft: -1,
          ArrowDown: -1,
          ArrowRight: 1,
          ArrowUp: 1,
          PageDown: -10,
          PageUp: 10,
          Home: -100,
          End: 100,
        }[event.key]
        if (!by) {
          return
        }
        event.preventDefault()
        change("volume", clamp(store.get().volume + by), {
          reason: "keyboard",
          event,
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, DialState>({
      state: (state) => ({ volume: state.volume }),
      attrs: (state) => ({
        role: "slider",
        tabindex: "0",
        "aria-valuemin": "0",
        "aria-valuemax": "100",
        "aria-valuenow": String(state.volume),
        style: "touch-action:none",
      }),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        keydown: (event, { api }) => api.keydown(event),
      },
    }),
  }),
})

const parts = createParts(volumeDial, { root: "div" })

const VolumeDial = parts.Root

function Example() {
  return (
    <div data-slot="speaker">
      <span data-slot="media">
        <SpeakerIcon aria-hidden="true" />
      </span>
      <div data-slot="stack">
        <h3>Kitchen Speaker</h3>
        <span data-slot="hint">Playing Morning Mix</span>
      </div>
      <VolumeDial aria-label="Volume">
        {({ volume }) => (
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle
              data-slot="volume-dial-track"
              cx="60"
              cy="60"
              r="54"
              pathLength="360"
              strokeDasharray={`${sweep} 360`}
              transform="rotate(135 60 60)"
            />
            <circle
              data-slot="volume-dial-level"
              cx="60"
              cy="60"
              r="54"
              pathLength="360"
              strokeDasharray={`${(volume / 100) * sweep} 360`}
              transform="rotate(135 60 60)"
            />
            <circle data-slot="volume-dial-cap" cx="60" cy="60" r="42" />
            <circle
              data-slot="volume-dial-mark"
              cx="60"
              cy="6"
              r="5"
              transform={`rotate(${(volume / 100 - 0.5) * sweep} 60 60)`}
            />
            <text x="60" y="60">
              {volume}
            </text>
          </svg>
        )}
      </VolumeDial>
    </div>
  )
}

export { Example }
