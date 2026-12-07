import * as React from "react"
import {
  announce,
  createChange,
  createFocusRecovery,
  createRovingFocus,
  createSelection,
  definePrimitive,
  selects,
  sourceOf,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  FileSpreadsheetIcon,
  FileTextIcon,
  FilmIcon,
  FolderIcon,
  ImageIcon,
  MusicIcon,
  PresentationIcon,
  StarIcon,
  type LucideIcon,
} from "lucide-react"

const files: Record<string, { name: string; icon: LucideIcon; size: string }> =
  {
    trip: { name: "Trip photos", icon: FolderIcon, size: "24 items" },
    receipts: { name: "Receipts", icon: FolderIcon, size: "9 items" },
    budget: { name: "Budget.xlsx", icon: FileSpreadsheetIcon, size: "48 KB" },
    notes: { name: "Meeting notes.md", icon: FileTextIcon, size: "6 KB" },
    pitch: { name: "Pitch deck.key", icon: PresentationIcon, size: "12 MB" },
    cover: { name: "Cover.png", icon: ImageIcon, size: "2.1 MB" },
    teaser: { name: "Teaser.mp4", icon: FilmIcon, size: "86 MB" },
    jingle: { name: "Jingle.mp3", icon: MusicIcon, size: "3.4 MB" },
  }

const counted = (count: number) => `${count} ${count === 1 ? "file" : "files"}`

type DriveState = {
  kept: string[]
  value: string[]
  starred: string[]
  focused: string | null
}

const drive = definePrimitive({
  name: "drive",
  state: (): DriveState => ({
    kept: Object.keys(files),
    value: [],
    starred: ["budget"],
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<DriveState, { value: string }>(context, {
      slot: "file",
      key: "focused",
    })
    const selection = createSelection(context, {
      key: "value",
      set: (value, details) => change("value", value, details),
      order: () => roving.items().map((item) => item.key),
      multiple: () => true,
    })
    const recovery = createFocusRecovery({
      fallback: ({ key }) => {
        const { kept } = store.get()
        const order = Object.keys(files)
        const next =
          kept.find((other) => order.indexOf(other) > order.indexOf(key)) ??
          kept.at(-1)
        return next
          ? context.element("file", next)
          : context.element("action", "restore")
      },
    })
    const remove = () => {
      const { kept, value } = store.get()
      if (value.length) {
        store.set({ kept: kept.filter((key) => !value.includes(key)) })
        change("value", [], { reason: "imperative" })
        announce(`Deleted ${counted(value.length)}.`)
      }
    }
    return {
      roving,
      recovery,
      press(event: MouseEvent, key: string) {
        const why = { reason: "item-press" as const, event }
        const touch = sourceOf(event) === "touch"
        if (event.shiftKey) {
          selection.extend(key, why)
        } else if (touch || event.metaKey || event.ctrlKey) {
          selection.toggle(key, why)
        } else {
          selection.choose(key, why)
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
          change("value", [], { reason: "escape-key", event })
        } else if (event.key === "Delete" || event.key === "Backspace") {
          remove()
        } else {
          const moved = roving.keydown(event, el)
          if (moved?.shift) {
            selection.extend(moved.key, {
              from: moved.from,
              reason: "list-navigation",
              event,
            })
          } else if (moved) {
            selection.setAnchor(moved.key)
          }
        }
      },
      act(action: string) {
        const { value, starred } = store.get()
        if (action === "restore") {
          store.set({ kept: Object.keys(files) })
        } else if (action === "delete") {
          remove()
        } else if (action === "star" && value.length) {
          const on = !value.every((key) => starred.includes(key))
          const others = starred.filter((key) => !value.includes(key))
          store.set({ starred: on ? [...others, ...value] : others })
          announce(`${on ? "Starred" : "Unstarred"} ${counted(value.length)}.`)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<
      object,
      { kept: string[]; selected: string[]; starred: string[] }
    >({
      state: (state) => ({
        kept: state.kept,
        selected: state.value,
        starred: state.starred,
      }),
    }),
    list: slot({
      attrs: () => ({ role: "listbox", "aria-multiselectable": "true" }),
    }),
    file: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        role: "option",
        "aria-selected": String(state.value.includes(part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      on: {
        click: (event, { api, key }) => api.press(event, key),
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.recovery.bind(el, part),
        ]
        return () => cleanups.forEach((cleanup) => cleanup?.())
      },
    }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "aria-disabled":
          key !== "restore" && !state.value.length ? "true" : undefined,
      }),
      press: ({ api, key }) => api.act(key),
      bind: (el, part) => part.api.recovery.bind(el, part),
    }),
  }),
})

const parts = createParts(drive, {
  root: "div",
  list: "div",
  file: "div",
  action: "button",
})

const Drive = parts.Root

const DriveList = parts.List

const DriveFile = parts.File

const DriveAction = parts.Action

function Example() {
  return (
    <Drive>
      {({ kept, selected, starred }) => (
        <>
          <div data-slot="drive-bar">
            <span data-slot="drive-count" role="status">
              {selected.length
                ? `${selected.length} selected`
                : counted(kept.length)}
            </span>
            <DriveAction value="star">
              {selected.length > 0 &&
              selected.every((key) => starred.includes(key))
                ? "Unstar"
                : "Star"}
            </DriveAction>
            <DriveAction value="delete" data-variant="destructive">
              Delete
            </DriveAction>
          </div>
          {kept.length > 0 ? (
            <DriveList aria-label="Files">
              {kept.map((key) => {
                const { name, icon: Icon, size } = files[key]
                return (
                  <DriveFile key={key} value={key}>
                    <Icon aria-hidden="true" />
                    <span data-slot="drive-name">{name}</span>
                    {starred.includes(key) && <StarIcon aria-label="Starred" />}
                    <span data-slot="hint">{size}</span>
                  </DriveFile>
                )
              })}
            </DriveList>
          ) : (
            <div data-slot="drive-empty">
              <span data-slot="hint">Nothing left in this folder.</span>
              <DriveAction value="restore">Restore Files</DriveAction>
            </div>
          )}
        </>
      )}
    </Drive>
  )
}

export { Example }
