import * as React from "react"
import {
  announce,
  bindDrag,
  bindDragPreview,
  createChange,
  createRovingFocus,
  definePrimitive,
  dragThreshold,
  type DragPreview,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  MusicIcon,
  type LucideIcon,
} from "lucide-react"

const folders: Record<string, string> = {
  downloads: "Downloads",
  work: "Work",
  travel: "Travel",
  music: "Music",
}

const files: Record<string, { name: string; size: string; icon: LucideIcon }> =
  {
    budget: { name: "Budget.csv", size: "24 KB", icon: FileSpreadsheetIcon },
    beach: { name: "Beach.jpg", size: "1.8 MB", icon: ImageIcon },
    agenda: { name: "Agenda.txt", size: "3 KB", icon: FileTextIcon },
    demo: { name: "Demo.mp3", size: "4.2 MB", icon: MusicIcon },
    tickets: { name: "Tickets.pdf", size: "310 KB", icon: FileTextIcon },
    roadmap: { name: "Roadmap.txt", size: "8 KB", icon: FileTextIcon },
    packing: { name: "Packing list.txt", size: "1 KB", icon: FileTextIcon },
  }

type FilingState = {
  contents: Record<string, string[]>
  open: string
  focused: string | null
  held: string | null
  dragging: string | null
  over: string | null
}

const filing = definePrimitive({
  name: "filing",
  state: (): FilingState => ({
    contents: {
      downloads: ["budget", "beach", "agenda", "demo", "tickets"],
      work: ["roadmap"],
      travel: ["packing"],
      music: [],
    },
    open: "downloads",
    focused: null,
    held: null,
    dragging: null,
    over: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<FilingState, { value: string }>(context, {
      slot: "file",
      key: "focused",
    })
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())
    const targets = () =>
      Object.keys(folders).filter((folder) => folder !== store.get().open)
    const folderAt = (x: number, y: number) =>
      targets().find((folder) => {
        const box = context.element("folder", folder)!.getBoundingClientRect()
        return (
          x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
        )
      }) ?? null
    const moveTo = (
      file: string,
      folder: string,
      details: { reason: "drag" | "move-key"; event: Event }
    ) => {
      const { contents, open } = store.get()
      const index = contents[open].indexOf(file)
      const rest = contents[open].filter((other) => other !== file)
      const moved = change(
        "contents",
        { ...contents, [open]: rest, [folder]: [...contents[folder], file] },
        details
      )
      if (!moved) {
        return
      }
      announce(`${files[file].name} moved to ${folders[folder]}.`)
      if (rest.length) {
        roving.focus(rest[Math.min(index, rest.length - 1)])
      } else {
        context.element("folder", open)?.focus()
      }
    }
    return {
      roving,
      open: (folder: string) =>
        store.set({ open: folder, focused: null, held: null, over: null }),
      release() {
        if (store.get().held) {
          store.set({ held: null, over: null })
        }
      },
      keydown(event: KeyboardEvent, key: string, el: HTMLElement) {
        const { held, over } = store.get()
        const isPress = event.key === "Enter" || event.key === " "
        if (held !== key) {
          if (!isPress) {
            roving.keydown(event, el)
            return
          }
          event.preventDefault()
          const [first] = targets()
          store.set({ held: key, over: first })
          announce(
            `${files[key].name} picked up. ${folders[first]}. Use the arrow keys to choose a folder, then press Enter.`
          )
          return
        }
        const step = {
          ArrowDown: 1,
          ArrowRight: 1,
          ArrowUp: -1,
          ArrowLeft: -1,
        }[event.key]
        if (step) {
          event.preventDefault()
          const list = targets()
          const index = list.indexOf(over!) + step
          const folder = list[(index + list.length) % list.length]
          store.set({ over: folder })
          announce(folders[folder])
        } else if (isPress) {
          event.preventDefault()
          store.set({ held: null, over: null })
          moveTo(key, over!, { reason: "move-key", event })
        } else if (event.key === "Escape") {
          event.preventDefault()
          store.set({ held: null, over: null })
          announce(`${files[key].name} put back.`)
        }
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        let preview: DragPreview | undefined
        stop?.()
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: (start) => {
            const label = el.firstElementChild as HTMLElement
            const box = label.getBoundingClientRect()
            preview = bindDragPreview(label, {
              x: box.left - 12,
              y: box.top - 8,
            })
            preview.move(start.clientX, start.clientY)
            store.set({ dragging: key, held: null })
          },
          onMove: ({ x, y }) => {
            preview?.move(x, y)
            store.set({ over: folderAt(x, y) })
          },
          onEnd: (end, canceled) => {
            const { over } = store.get()
            stop?.()
            if (preview && over && !canceled) {
              moveTo(key, over, { reason: "drag", event: end })
            }
          },
        })
        stop = () => {
          release()
          preview?.remove()
          stop = undefined
          if (preview) {
            store.set({ dragging: null, over: null })
          }
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { open: string; contents: Record<string, string[]> }>({
      state: (state) => ({ open: state.open, contents: state.contents }),
    }),
    folder: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "aria-current": state.open === key ? "true" : undefined,
        "data-over": state.over === key ? "" : undefined,
      }),
      press: ({ api, key }) => api.open(key),
    }),
    files: slot({
      attrs: (state) => ({
        role: "listbox",
        "aria-label": `Files in ${folders[state.open]}`,
      }),
    }),
    file: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-selected": String(state.held === part.key),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": state.dragging === part.key ? "" : undefined,
        style: "touch-action:none;user-select:none",
      }),
      on: {
        keydown: (event, { el, api, key }) => api.keydown(event, key, el!),
        pointerdown: (event, { el, api, key }) =>
          api.pointerdown(event, key, el!),
        focusout: (_event, { api }) => api.release(),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(filing, {
  root: "div",
  folder: "button",
  files: "div",
  file: "div",
})

const Filing = parts.Root

const FilingFolder = parts.Folder

const FilingFiles = parts.Files

const FilingFile = parts.File

function Example() {
  return (
    <Filing>
      {({ open, contents }) => (
        <>
          <nav data-slot="filing-folders" aria-label="Folders">
            {Object.entries(folders).map(([key, name]) => (
              <FilingFolder key={key} value={key}>
                <FolderIcon aria-hidden="true" />
                {name}
                <span data-slot="hint">{contents[key].length}</span>
              </FilingFolder>
            ))}
          </nav>
          <section data-slot="filing-pane" aria-label={folders[open]}>
            <h3>{folders[open]}</h3>
            <FilingFiles>
              {contents[open].map((key) => {
                const { name, size, icon: Icon } = files[key]
                return (
                  <FilingFile key={key} value={key}>
                    <span data-slot="filing-label">
                      <Icon aria-hidden="true" />
                      {name}
                    </span>
                    <span data-slot="hint">{size}</span>
                  </FilingFile>
                )
              })}
            </FilingFiles>
            {contents[open].length === 0 && (
              <p data-slot="hint">Drag a file onto this folder to fill it.</p>
            )}
          </section>
        </>
      )}
    </Filing>
  )
}

export { Example }
