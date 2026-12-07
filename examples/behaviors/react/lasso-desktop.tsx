import * as React from "react"
import {
  createChange,
  createLasso,
  createRovingFocus,
  createSelection,
  css,
  definePrimitive,
  live,
  spatialMove,
  type LassoDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  FileArchiveIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  MusicIcon,
  type LucideIcon,
} from "lucide-react"

const files: Record<string, { name: string; icon: LucideIcon; cell: string }> =
  {
    projects: { name: "Projects", icon: FolderIcon, cell: "1 / 1" },
    photos: { name: "Photos", icon: FolderIcon, cell: "2 / 1" },
    invoices: { name: "Invoices", icon: FolderIcon, cell: "3 / 1" },
    notes: { name: "Notes.txt", icon: FileTextIcon, cell: "1 / 2" },
    budget: { name: "Budget.csv", icon: FileSpreadsheetIcon, cell: "2 / 2" },
    cover: { name: "Cover.png", icon: ImageIcon, cell: "1 / 4" },
    demo: { name: "Demo.mp3", icon: MusicIcon, cell: "2 / 4" },
    backup: { name: "Backup.zip", icon: FileArchiveIcon, cell: "4 / 4" },
  }

type DesktopState = {
  selected: string[]
  focused: string | null
  lasso: LassoDraft | null
}

const desktop = definePrimitive({
  name: "deskicons",
  state: (): DesktopState => ({ selected: [], focused: null, lasso: null }),
  live: ["lasso"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<DesktopState, { value: string }>(context, {
      slot: "file",
      key: "focused",
      move: spatialMove(),
    })
    const selection = createSelection(context, {
      key: "selected",
      set: (value, details) => change("selected", value, details),
      order: () => Object.keys(files),
      multiple: () => true,
    })
    return {
      roving,
      lasso: createLasso<DesktopState>(context, {
        slot: "file",
        draft: "lasso",
        selected: () => store.get().selected,
        set: (keys, details) => change("selected", keys, details),
        message: (count) =>
          `${count} ${count === 1 ? "file" : "files"} selected`,
      }),
      press(event: PointerEvent, key: string) {
        const details = { reason: "item-press", event }
        if (event.shiftKey || event.metaKey || event.ctrlKey) {
          selection.toggle(key, details)
        } else {
          selection.choose(key, details)
        }
      },
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if ((event.metaKey || event.ctrlKey) && event.key === "a") {
          event.preventDefault()
          selection.toggleAll({ reason: "list-navigation", event })
        } else if (event.key === " ") {
          event.preventDefault()
          selection.toggle(key, { reason: "item-press", event })
        } else if (event.key === "Escape") {
          change("selected", [], { reason: "escape-key", event })
        } else {
          roving.keydown(event, el)
        }
      },
      clear: (event: Event) =>
        change("selected", [], { reason: "outside-press", event }),
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: () => ({
        role: "listbox",
        "aria-multiselectable": "true",
        style: "position:relative;touch-action:none;user-select:none",
      }),
      live: live<DesktopState, any, object>((state) => ({
        "data-drawing": state.lasso ? "" : undefined,
      })),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) {
            api.lasso.pointerdown(event, el!)
          }
        },
        click: (event, { el, api }) => {
          if (event.target === el && !event.shiftKey) {
            api.clear(event)
          }
        },
      },
    }),
    file: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-selected": String(state.selected.includes(part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        style: css({ "grid-area": files[part.key].cell }),
      }),
      live: live<DesktopState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-lassoed": api.lasso.touches(state, key) ? "" : undefined,
        })
      ),
      on: {
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
        pointerdown: (event, { api, key }) => api.press(event, key),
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
