import * as React from "react"
import {
  createTypeahead,
  definePrimitive,
  idPart,
  isTypeaheadKey,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  FileIcon,
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  type LucideIcon,
} from "lucide-react"

const files: { name: string; kind: string; size: string; icon: LucideIcon }[] =
  [
    { name: "Invoices", kind: "Folder", size: "12 items", icon: FolderIcon },
    { name: "New Folder", kind: "Folder", size: "0 items", icon: FolderIcon },
    { name: "New Logo.png", kind: "Image", size: "1.2 MB", icon: ImageIcon },
    { name: "Notes.txt", kind: "Text", size: "4 KB", icon: FileTextIcon },
    { name: "Photos", kind: "Folder", size: "86 items", icon: FolderIcon },
    { name: "Plan.pdf", kind: "Document", size: "310 KB", icon: FileIcon },
    { name: "Poster.png", kind: "Image", size: "2.4 MB", icon: ImageIcon },
    { name: "Report.pdf", kind: "Document", size: "96 KB", icon: FileIcon },
  ]

const names = files.map((file) => file.name)

const moves: Record<string, (index: number) => number> = {
  ArrowDown: (index) => Math.min(index + 1, names.length - 1),
  ArrowUp: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: () => names.length - 1,
}

type FolderViewState = { selected: string }

const folderView = definePrimitive({
  name: "folder-view",
  state: (): FolderViewState => ({ selected: "Invoices" }),
  api: ({ store }) => {
    const typeahead = createTypeahead(1000)
    return {
      select(name: string) {
        store.set({ selected: name })
      },
      keydown(event: KeyboardEvent) {
        if (event.key === "Escape") {
          typeahead.reset()
          return
        }
        const move = moves[event.key]
        if (!move && !isTypeaheadKey(event)) {
          return
        }
        event.preventDefault()
        const current = names.indexOf(store.get().selected)
        const next = move ? move(current) : typeahead(event.key, names, current)
        if (next !== -1) {
          store.set({ selected: names[next] })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    list: slot({
      attrs: (state, part) => ({
        role: "listbox",
        tabindex: "0",
        "aria-activedescendant": `${part.id}-${idPart(state.selected)}`,
      }),
      on: { keydown: (event, { api }) => api.keydown(event) },
    }),
    file: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ selected: ({ key }) => [key] }),
      attrs: (state, part) => ({
        role: "option",
        id: `${part.id}-${idPart(part.key)}`,
        "aria-selected": String(state.selected === part.key),
      }),
      press: ({ api, key }) => api.select(key),
    }),
  }),
})

const parts = createParts(folderView, {
  root: "div",
  list: "div",
  file: "div",
})

const FolderView = parts.Root

const FolderViewList = parts.List

const FolderViewFile = parts.File

function Example() {
  return (
    <FolderView>
      <div data-slot="folder-view-bar">
        <strong>Documents</strong>
        <span data-slot="hint">{files.length} items</span>
      </div>
      <div data-slot="folder-view-head" aria-hidden="true">
        <span>Name</span>
        <span>Kind</span>
        <span>Size</span>
      </div>
      <FolderViewList aria-label="Documents">
        {files.map(({ name, kind, size, icon: Icon }) => (
          <FolderViewFile key={name} value={name}>
            <Icon aria-hidden="true" />
            <span>{name}</span>
            <span>{kind}</span>
            <span>{size}</span>
          </FolderViewFile>
        ))}
      </FolderViewList>
    </FolderView>
  )
}

export { Example }
