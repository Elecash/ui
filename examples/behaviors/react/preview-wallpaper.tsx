import * as React from "react"
import {
  createChange,
  createPreview,
  createRovingFocus,
  css,
  definePrimitive,
  selects,
  spatialMove,
  type ChangeDetails,
  type PreviewReason,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const papers: Record<string, { name: string; paint: string }> = {
  dawn: {
    name: "Dawn",
    paint:
      "radial-gradient(70% 60% at 50% 105%, #ffe2a8 0 20%, transparent 70%), linear-gradient(175deg, #5f6fb6, #f0a08c 62%, #ffd3a0)",
  },
  dunes: {
    name: "Dunes",
    paint:
      "radial-gradient(85% 60% at 82% 118%, #c57f4c 0 60%, transparent 61%), radial-gradient(100% 70% at 12% 125%, #dc9f63 0 60%, transparent 61%), linear-gradient(#f8e2bd, #f2c48c)",
  },
  lagoon: {
    name: "Lagoon",
    paint:
      "radial-gradient(60% 80% at 15% 10%, #c8f2dc, transparent 70%), linear-gradient(200deg, #17788a, #4fc4b6 60%, #a8ecd4)",
  },
  meadow: {
    name: "Meadow",
    paint:
      "radial-gradient(110% 70% at 28% 125%, #3d8c50 0 60%, transparent 61%), radial-gradient(90% 60% at 92% 122%, #68b061 0 60%, transparent 61%), linear-gradient(#b9e3f2, #eaf6da)",
  },
  dusk: {
    name: "Dusk",
    paint:
      "radial-gradient(50% 40% at 70% 100%, #ffb27a, transparent 75%), linear-gradient(175deg, #29285c, #8b4f93 55%, #ee8d6d)",
  },
  night: {
    name: "Night",
    paint:
      "radial-gradient(55% 50% at 78% 18%, #40569c, transparent 70%), linear-gradient(#0c122e, #1c2757)",
  },
}

type WallpapersState = {
  value: string
  preview: string | null
  focused: string | null
}

type WallpapersOptions = {
  defaultValue: string
  onValueChange?: (value: string, details: ChangeDetails<"item-press">) => void
  onPreviewChange?: (
    preview: string | null,
    details: ChangeDetails<PreviewReason>
  ) => void
}

const wallpapers = definePrimitive({
  name: "wallpapers",
  options: {
    defaultValue: "string",
    onValueChange: "callback",
    onPreviewChange: "callback",
  },
  state: (options: WallpapersOptions): WallpapersState => ({
    value: options.defaultValue,
    preview: null,
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const nearest = spatialMove()
    return {
      roving: createRovingFocus<WallpapersState, { value: string }>(context, {
        slot: "paper",
        key: "focused",
        move: (event, item) =>
          nearest(event, item) ??
          (event.key.startsWith("Arrow") ? item.from.key : undefined),
        preferred: (item) => store.get().value === item.key,
      }),
      preview: createPreview<WallpapersState>(context, {
        key: "preview",
        slot: "paper",
        value: () => store.get().value,
        set: (value, details) => change("preview", value, details),
        choose: (key, details) => change("value", key, details),
        label: (key) => papers[key].name,
        message: (label) => `Trying ${label} on the desktop. Enter keeps it.`,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: () => ({ role: "radiogroup" }),
      on: {
        focusout: (event, { el, api }) => {
          if (!el?.contains(event.relatedTarget as Node)) {
            api.preview.clear({ reason: "focus-out", event })
          }
        },
      },
    }),
    paper: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        type: "button",
        role: "radio",
        "aria-checked": String(state.value === part.key),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-previewing": state.preview === part.key ? "" : undefined,
        style: css({ "--paint": papers[part.key].paint }),
      }),
      on: {
        pointerenter: (event, { api, key }) =>
          api.preview.show(key, { reason: "item-hover", event }),
        pointerleave: (event, { api }) =>
          api.preview.clear({ reason: "item-hover", event }),
        click: (event, { api, key }) => api.preview.choose(key, { event }),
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

const parts = createParts(wallpapers, { root: "div", paper: "button" })

const Wallpapers = parts.Root

const WallpapersPaper = parts.Paper

function Example() {
  const [chosen, setChosen] = React.useState("dunes")
  const [preview, setPreview] = React.useState<string | null>(null)
  const shown = papers[preview ?? chosen]
  return (
    <div data-slot="wallpapers-settings">
      <div
        data-slot="wallpapers-screen"
        role="img"
        aria-label={`A desktop with the ${shown.name} wallpaper`}
        style={{ "--paint": shown.paint } as React.CSSProperties}
      />
      <Wallpapers
        aria-label="Wallpaper"
        defaultValue="dunes"
        onValueChange={setChosen}
        onPreviewChange={setPreview}
      >
        {Object.entries(papers).map(([key, paper]) => (
          <WallpapersPaper key={key} value={key}>
            {paper.name}
          </WallpapersPaper>
        ))}
      </Wallpapers>
    </div>
  )
}

export { Example }
