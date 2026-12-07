import * as React from "react"
import {
  createChange,
  createRovingFocus,
  createTreeReorder,
  css,
  definePrimitive,
  type TreeReorderDraft,
  type TreeReorderRow,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { ChevronRightIcon, FileTextIcon, FolderIcon } from "lucide-react"

const folders: Record<string, { name: string; files: string[] }> = {
  projects: { name: "Projects", files: ["roadmap.md"] },
  website: { name: "Website", files: ["home.md", "pricing.md", "about.md"] },
  drafts: { name: "Drafts", files: ["new-menu.md"] },
  launch: { name: "Launch", files: ["checklist.md", "invites.md"] },
  recipes: { name: "Recipes", files: ["shopping-list.md"] },
  soups: { name: "Soups", files: ["tomato.md", "leek-and-potato.md"] },
  baking: { name: "Baking", files: ["banana-bread.md"] },
  travel: { name: "Travel", files: ["packing-list.md", "tickets.md"] },
  archive: { name: "Archive", files: [] },
}

const hasFolders = (rows: readonly TreeReorderRow[], index: number) =>
  (rows[index + 1]?.depth ?? 0) > rows[index].depth

const parentOf = (rows: readonly TreeReorderRow[], key: string) => {
  const index = rows.findIndex((row) => row.key === key)
  for (let above = index - 1; above >= 0; above--) {
    if (rows[above].depth < rows[index].depth) {
      return rows[above].key
    }
  }
  return null
}

const pathOf = (rows: readonly TreeReorderRow[], key: string) => {
  const path: string[] = []
  for (let at = parentOf(rows, key); at; at = parentOf(rows, at)) {
    path.unshift(folders[at].name)
  }
  return path
}

const openRows = (
  rows: readonly TreeReorderRow[],
  expanded: readonly string[],
  moving: string | undefined
) => {
  let closed = Infinity
  return rows.filter((row) => {
    if (row.depth <= closed) {
      closed = Infinity
    }
    if (row.depth > closed) {
      return row.key === moving
    }
    if (!expanded.includes(row.key)) {
      closed = row.depth
    }
    return true
  })
}

type FiletreeState = {
  rows: TreeReorderRow[]
  expanded: string[]
  current: string
  focused: string | null
  moving: TreeReorderDraft | null
}

const filetree = definePrimitive({
  name: "filetree",
  state: (): FiletreeState => ({
    rows: [
      { key: "projects", depth: 0 },
      { key: "website", depth: 1 },
      { key: "drafts", depth: 2 },
      { key: "launch", depth: 1 },
      { key: "recipes", depth: 0 },
      { key: "soups", depth: 1 },
      { key: "baking", depth: 1 },
      { key: "travel", depth: 0 },
      { key: "archive", depth: 0 },
    ],
    expanded: ["projects", "website"],
    current: "website",
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<FiletreeState, { value: string }>(
      context,
      { slot: "folder", key: "focused" }
    )
    const setExpanded = (key: string, open: boolean) => {
      const expanded = store.get().expanded.filter((other) => other !== key)
      store.set({ expanded: open ? [...expanded, key] : expanded })
    }
    const tree = createTreeReorder<FiletreeState>(context, {
      key: "rows",
      draft: "moving",
      set: (value, details) => {
        if (!change("rows", value, details)) {
          return false
        }
        if (details.parent) {
          setExpanded(details.parent, true)
        }
        return true
      },
      indent: () => 16,
      label: (key) => folders[key].name,
    })
    const open = (key: string) => store.set({ current: key })
    return {
      roving,
      tree,
      open,
      toggle(key: string) {
        setExpanded(key, !store.get().expanded.includes(key))
      },
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        const { rows, expanded, moving } = store.get()
        if (!moving?.keys.length && event.key === "Enter") {
          event.preventDefault()
          return open(key)
        }
        if (tree.keydown(event, key)) {
          return
        }
        const index = rows.findIndex((row) => row.key === key)
        const isOpen = hasFolders(rows, index) && expanded.includes(key)
        const parent = parentOf(rows, key)
        if (event.key === "ArrowRight" && hasFolders(rows, index)) {
          event.preventDefault()
          if (isOpen) {
            roving.focus(rows[index + 1].key)
          } else {
            setExpanded(key, true)
          }
        } else if (event.key === "ArrowLeft" && (isOpen || parent)) {
          event.preventDefault()
          if (isOpen) {
            setExpanded(key, false)
          } else {
            roving.focus(parent!)
          }
        } else {
          roving.keydown(event, el)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    tree: slot<object, { rows: TreeReorderRow[] }>({
      state: (state, { api }) => ({
        rows: openRows(
          api.tree.rows(state),
          state.expanded,
          state.moving?.keys.length ? state.moving.key : undefined
        ),
      }),
      attrs: (_state, { id }) => ({
        role: "tree",
        "aria-describedby": `${id}-keys`,
      }),
    }),
    folder: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const rows = part.api.tree.rows(state)
        const index = rows.findIndex((row) => row.key === part.key)
        return {
          role: "treeitem",
          "aria-level": String(rows[index].depth + 1),
          "aria-expanded": hasFolders(rows, index)
            ? String(state.expanded.includes(part.key))
            : undefined,
          "aria-current": state.current === part.key ? "true" : undefined,
          tabindex: part.api.roving.tabIndex(state, part),
          "data-moving": part.api.tree.moving(state, part.key) ? "" : undefined,
          "data-dragging": part.api.tree.dragging(state, part.key)
            ? ""
            : undefined,
          style: css({
            "--depth": String(rows[index].depth),
            "touch-action": "none",
            "user-select": "none",
          }),
        }
      },
      on: {
        click: (_event, { api, key }) => api.open(key),
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
        pointerdown: (event, { api, key }) => api.tree.pointerdown(event, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.tree.bind(el, part.key),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
    toggle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ "aria-hidden": "true" }),
      on: {
        pointerdown: (event) => event.preventDefault(),
        click: (event, { api, key }) => {
          event.stopPropagation()
          api.toggle(key)
        },
      },
    }),
    pane: slot<object, { folder: string; path: string[] }>({
      state: (state) => ({
        folder: state.current,
        path: pathOf(state.rows, state.current),
      }),
      attrs: () => ({ role: "region" }),
    }),
    keys: slot({
      attrs: (_state, { id }) => ({ id: `${id}-keys`, hidden: "" }),
    }),
  }),
})

const parts = createParts(filetree, {
  root: "div",
  tree: "div",
  folder: "div",
  toggle: "span",
  pane: "div",
  keys: "p",
})

const Filetree = parts.Root

const FiletreeTree = parts.Tree

const FiletreeFolder = parts.Folder

const FiletreeToggle = parts.Toggle

const FiletreePane = parts.Pane

const FiletreeKeys = parts.Keys

function Example() {
  return (
    <Filetree>
      <FiletreeTree aria-label="Folders">
        {({ rows }) =>
          rows.map((row) => (
            <FiletreeFolder key={row.key} value={row.key}>
              <FiletreeToggle value={row.key}>
                <ChevronRightIcon />
              </FiletreeToggle>
              <FolderIcon aria-hidden="true" />
              <span>{folders[row.key].name}</span>
              <span data-slot="hint">{folders[row.key].files.length}</span>
            </FiletreeFolder>
          ))
        }
      </FiletreeTree>
      <FiletreePane aria-label="Open folder">
        {({ folder, path }) => (
          <>
            <span data-slot="hint">{path.join(" / ") || "All folders"}</span>
            <h3>{folders[folder].name}</h3>
            {folders[folder].files.length ? (
              <ul>
                {folders[folder].files.map((file) => (
                  <li key={file} data-slot="row">
                    <FileTextIcon aria-hidden="true" />
                    {file}
                  </li>
                ))}
              </ul>
            ) : (
              <p data-slot="hint">No files yet.</p>
            )}
          </>
        )}
      </FiletreePane>
      <FiletreeKeys>
        Enter opens a folder, and Right and Left show and hide the folders in
        it. Space picks up a folder with everything in it. Up and Down move it,
        Left and Right change its level, Space drops it and Escape puts it back.
      </FiletreeKeys>
    </Filetree>
  )
}

export { Example }
