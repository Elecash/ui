import * as React from "react"
import {
  createChange,
  createLasso,
  createMove,
  createRovingFocus,
  css,
  definePrimitive,
  live,
  spatialMove,
  type LassoDraft,
  type MoveDraft,
  type MovePoint,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  MusicIcon,
  type LucideIcon,
} from "lucide-react"

const files: Record<string, { name: string; icon: LucideIcon; at: MovePoint }> =
  {
    projects: { name: "Projects", icon: FolderIcon, at: { x: 16, y: 16 } },
    invoices: { name: "Invoices", icon: FolderIcon, at: { x: 16, y: 96 } },
    notes: { name: "Notes.txt", icon: FileTextIcon, at: { x: 96, y: 16 } },
    cover: { name: "Cover.png", icon: ImageIcon, at: { x: 96, y: 96 } },
    demo: { name: "Demo.mp3", icon: MusicIcon, at: { x: 16, y: 176 } },
  }

type DesktopState = {
  positions: Record<string, MovePoint>
  selected: string[]
  focused: string | null
  moving: MoveDraft | null
  lasso: LassoDraft | null
}

const desktop = definePrimitive({
  name: "desk",
  state: (): DesktopState => ({
    positions: Object.fromEntries(
      Object.entries(files).map(([key, file]) => [key, file.at])
    ),
    selected: [],
    focused: null,
    moving: null,
    lasso: null,
  }),
  live: ["moving", "lasso"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    return {
      roving: createRovingFocus<DesktopState, { value: string }>(context, {
        slot: "file",
        key: "focused",
        move: spatialMove(),
      }),
      move: createMove<DesktopState>(context, {
        key: "positions",
        draft: "moving",
        set: (value, details) => change("positions", value, details),
        group: (key) =>
          store.get().selected.includes(key) ? store.get().selected : [key],
        step: () => 4,
        bounds: () => {
          const desk = context.element("root")!
          return {
            minX: 0,
            minY: 0,
            maxX: desk.clientWidth - 72,
            maxY: desk.clientHeight - 72,
          }
        },
        label: (key) => files[key].name,
        message: ({ keys, label }) =>
          keys.length > 1 ? `Moved ${keys.length} files.` : `Moved ${label}.`,
      }),
      lasso: createLasso<DesktopState>(context, {
        slot: "file",
        draft: "lasso",
        selected: () => store.get().selected,
        set: (keys, details) => change("selected", keys, details),
        message: (count) =>
          `${count} ${count === 1 ? "file" : "files"} selected`,
      }),
      select(key: string, add: boolean) {
        const { selected } = store.get()
        if (add) {
          store.set({
            selected: selected.includes(key)
              ? selected.filter((other) => other !== key)
              : [...selected, key],
          })
        } else if (!selected.includes(key)) {
          store.set({ selected: [key] })
        }
      },
      clear: () => store.set({ selected: [] }),
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: () => ({
        role: "listbox",
        "aria-multiselectable": "true",
        style: "position:relative;touch-action:none;user-select:none",
      }),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target !== el) {
            return
          }
          if (!event.shiftKey) {
            api.clear()
          }
          api.lasso.pointerdown(event, el!)
        },
      },
    }),
    file: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const at = state.positions[part.key]
        return {
          role: "option",
          "aria-selected": String(state.selected.includes(part.key)),
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            position: "absolute",
            left: `${at.x}px`,
            top: `${at.y}px`,
          }),
        }
      },
      live: live<DesktopState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-dragging": api.move.dragging(state, key) ? "" : undefined,
          "data-lassoed": api.lasso.touches(state, key) ? "" : undefined,
          style: api.move.style(state, key),
        })
      ),
      on: {
        keydown: (event, { el, api, key }) => {
          if (event.key === " ") {
            event.preventDefault()
            return api.select(key, true)
          }
          api.move.keydown(event, key) || api.roving.keydown(event, el!)
        },
        pointerdown: (event, { el, api, key }) => {
          api.select(key, event.shiftKey)
          api.move.pointerdown(event, key, el!)
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    lasso: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live<DesktopState, any, object>((state, { api }) => ({
        style: api.lasso.style(state),
      })),
    }),
  }),
})

const parts = createParts(desktop, { root: "div", file: "div", lasso: "div" })

const Desktop = parts.Root

const DesktopFile = parts.File

const DesktopLasso = parts.Lasso

function Example() {
  return (
    <Desktop aria-label="Desktop">
      {Object.entries(files).map(([key, { name, icon: Icon }]) => (
        <DesktopFile key={key} value={key}>
          <Icon aria-hidden="true" />
          {name}
        </DesktopFile>
      ))}
      <DesktopLasso />
    </Desktop>
  )
}

export { Example }
