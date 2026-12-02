import * as React from "react"
import {
  createChange,
  createPreview,
  createRovingFocus,
  css,
  definePrimitive,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const looks: Record<string, { name: string; filter: string }> = {
  normal: { name: "Normal", filter: "none" },
  mono: { name: "Mono", filter: "grayscale(1) contrast(1.1)" },
  warm: { name: "Warm", filter: "sepia(0.5) saturate(1.4)" },
  vivid: { name: "Vivid", filter: "saturate(1.8) contrast(1.1)" },
  fade: { name: "Fade", filter: "saturate(0.7) contrast(0.8) brightness(1.1)" },
}

type DarkroomState = {
  value: string
  preview: string | null
  focused: string | null
}

const darkroom = definePrimitive({
  name: "darkroom",
  state: (): DarkroomState => ({
    value: "normal",
    preview: null,
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    return {
      roving: createRovingFocus<DarkroomState, { value: string }>(context, {
        slot: "filter",
        key: "focused",
        orientation: () => "both",
        preferred: (item) => store.get().value === item.key,
      }),
      preview: createPreview<DarkroomState>(context, {
        key: "preview",
        slot: "filter",
        value: () => store.get().value,
        choose: (key, details) => change("value", key, details),
        label: (key) => `the ${looks[key].name} filter`,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    photo: slot({
      attrs: (state) => ({
        style: css({ "--look": looks[state.preview ?? state.value].filter }),
      }),
    }),
    strip: slot({
      attrs: () => ({ role: "radiogroup" }),
      on: {
        focusout: (event, { el, api }) => {
          if (
            api.preview.dragging() ||
            el?.contains(event.relatedTarget as Node)
          ) {
            return
          }
          api.preview.clear({ reason: "focus-out", event })
        },
      },
    }),
    filter: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        type: "button",
        role: "radio",
        "aria-checked": String(state.value === part.key),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-previewing": state.preview === part.key ? "" : undefined,
        style: css({
          "--look": looks[part.key].filter,
          "touch-action": "none",
        }),
      }),
      on: {
        pointerdown: (event, { el, api, key }) =>
          api.preview.pointerdown(event, key, el!.parentElement!),
        keydown: (event, { el, api, key }) => {
          if (api.preview.keydown(event, key)) {
            return
          }
          const moved = api.roving.keydown(event, el!)
          if (moved) {
            api.preview.show(moved.key, { reason: "list-navigation", event })
          }
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(darkroom, {
  root: "div",
  photo: "div",
  strip: "div",
  filter: "button",
})

const Darkroom = parts.Root

const DarkroomPhoto = parts.Photo

const DarkroomStrip = parts.Strip

const DarkroomFilter = parts.Filter

function Scene(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 480 200" preserveAspectRatio="xMidYMid slice" {...props}>
      <rect width="480" height="200" fill="#a9daf2" />
      <circle cx="300" cy="62" r="20" fill="#ffd45e" />
      <ellipse cx="184" cy="56" rx="26" ry="9" fill="#fff" />
      <ellipse cx="200" cy="48" rx="16" ry="9" fill="#fff" />
      <path
        d="M0 122 90 74l60 40 70-52 80 50 60-34 120 52v68H0z"
        fill="#86b89a"
      />
      <path d="M0 140l110-26 100 22 90-20 180 30v54H0z" fill="#4c8f6c" />
      <rect y="150" width="480" height="50" fill="#3e9ac4" />
      <rect y="150" width="480" height="3" fill="#6bbbdc" />
      <path d="M226 170h30l-6 8h-18z" fill="#c8553d" />
      <path d="M242 168v-26l14 24z" fill="#fff" />
      <path d="M239 168v-18l-10 16z" fill="#f1f1f1" />
      <path d="M0 200v-12q120-16 240-4t240-8v24z" fill="#eecb7c" />
    </svg>
  )
}

function Example() {
  return (
    <Darkroom>
      <DarkroomPhoto>
        <Scene role="img" aria-label="A sailboat on a lake below green hills" />
      </DarkroomPhoto>
      <DarkroomStrip aria-label="Filter">
        {Object.entries(looks).map(([key, look]) => (
          <DarkroomFilter key={key} value={key}>
            <Scene aria-hidden="true" />
            {look.name}
          </DarkroomFilter>
        ))}
      </DarkroomStrip>
    </Darkroom>
  )
}

export { Example }
