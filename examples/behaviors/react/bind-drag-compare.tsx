import * as React from "react"
import { bindDrag, createChange, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { ChevronsLeftRightIcon } from "lucide-react"

const looks = {
  original: {
    label: "Original photo: a sailboat below two hills on a gray morning",
    sky: "#c3c8cf",
    sun: "#dcdfe3",
    far: "#9aa1ab",
    near: "#7b838e",
    sea: "#a7afb9",
    hull: "#646b75",
  },
  edited: {
    label: "Edited photo: the same sailboat and hills in a warm sunrise",
    sky: "#fbc98e",
    sun: "#fff4d6",
    far: "#e58f6c",
    near: "#7a5a80",
    sea: "#3f83a8",
    hull: "#7a3b2e",
  },
}

type CompareState = { position: number }

const clamp = (position: number) => Math.min(100, Math.max(0, position))

const compare = definePrimitive({
  name: "compare",
  state: (): CompareState => ({ position: 50 }),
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
        const moveTo = (pointer: PointerEvent) => {
          const box = el.getBoundingClientRect()
          const position = ((pointer.clientX - box.left) / box.width) * 100
          change("position", clamp(position), {
            reason: "drag",
            event: pointer,
          })
        }
        stop?.()
        moveTo(event)
        stop = bindDrag(el, event, {
          onMove: (sample) => moveTo(sample.event),
          onEnd: () => (stop = undefined),
        })
      },
      keydown(event: KeyboardEvent) {
        const by = {
          ArrowLeft: -5,
          ArrowDown: -5,
          ArrowRight: 5,
          ArrowUp: 5,
          Home: -100,
          End: 100,
        }[event.key]
        if (!by) {
          return
        }
        event.preventDefault()
        change("position", clamp(Math.round(store.get().position) + by), {
          reason: "keyboard",
          event,
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ style: `--position:${state.position}%` }),
    }),
    slider: slot({
      attrs: (state) => ({
        role: "slider",
        tabindex: "0",
        "aria-valuemin": "0",
        "aria-valuemax": "100",
        "aria-valuenow": String(Math.round(state.position)),
        "aria-valuetext": `${Math.round(state.position)}%`,
        style: "touch-action:pan-y",
      }),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        keydown: (event, { api }) => api.keydown(event),
      },
    }),
  }),
})

const parts = createParts(compare, { root: "div", slider: "div" })

const Compare = parts.Root

const CompareSlider = parts.Slider

function Photo({ look }: { look: keyof typeof looks }) {
  const { label, sky, sun, far, near, sea, hull } = looks[look]
  return (
    <svg role="img" aria-label={label} viewBox="0 0 320 180">
      <rect width="320" height="180" fill={sky} />
      <circle cx="232" cy="66" r="22" fill={sun} />
      <path d="M0 122 86 48l58 62 44-36 132 62v44H0z" fill={far} />
      <path d="M0 136l72-28 66 24 62-20 120 30v38H0z" fill={near} />
      <rect y="142" width="320" height="38" fill={sea} />
      <path d="M84 160h20l-4 6H88z" fill={hull} />
      <path d="M94 158v-14l8 12z" fill="#fff" />
    </svg>
  )
}

function Example() {
  return (
    <Compare>
      <div data-slot="compare-edited">
        <Photo look="edited" />
        <span data-slot="badge">Edited</span>
      </div>
      <div data-slot="compare-original">
        <Photo look="original" />
        <span data-slot="badge">Original</span>
      </div>
      <CompareSlider aria-label="Original shown">
        <span data-slot="compare-grip">
          <ChevronsLeftRightIcon aria-hidden="true" />
        </span>
      </CompareSlider>
    </Compare>
  )
}

export { Example }
