import * as React from "react"
import {
  createRovingFocus,
  createTreeCollection,
  createTypeahead,
  css,
  definePrimitive,
  isTypeaheadKey,
  treeDataNodes,
  treeFromPaths,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  ChevronRightIcon,
  FileCodeIcon,
  FileCogIcon,
  FileImageIcon,
  FileTextIcon,
  FolderIcon,
  FolderOpenIcon,
} from "lucide-react"

const sizes: Record<string, string> = {
  "src/components/header.tsx": "2.1 KB",
  "src/components/footer.tsx": "0.9 KB",
  "src/lib/date.ts": "1.8 KB",
  "src/lib/prices.ts": "0.6 KB",
  "src/pages/index.tsx": "3.4 KB",
  "src/pages/menu.tsx": "5.2 KB",
  "public/logo.svg": "4.2 KB",
  "public/photos/bread.jpg": "182 KB",
  "public/photos/cake.jpg": "236 KB",
  "README.md": "2.6 KB",
  "settings.json": "0.4 KB",
}

const items = treeFromPaths([...Object.keys(sizes), "drafts/"])

const kinds: Record<string, string> = {
  tsx: "Page code",
  ts: "Code",
  svg: "Vector image",
  jpg: "Photo",
  md: "Text",
  json: "Settings",
}

const nameOf = (key: string) => key.split("/").at(-1)!

const extensionOf = (key: string) => key.split(".").at(-1)!

type ExplorerState = {
  expanded: string[]
  selected: string
  focused: string | null
}

type SelectedInfo = {
  name: string
  path: string[]
  kind: string
  size: string
}

const explorer = definePrimitive({
  name: "explorer",
  state: (): ExplorerState => ({
    expanded: ["src", "src/lib"],
    selected: "src/lib/date.ts",
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const tree = createTreeCollection(treeDataNodes(items))
    const roving = createRovingFocus<ExplorerState, { value: string }>(
      context,
      {
        slot: "item",
        key: "focused",
        preferred: (item) => item.key === store.get().selected,
        claims: (state, item) =>
          item.key === state.selected ||
          !tree.visible(state.expanded).includes(state.selected),
      }
    )
    const typeahead = createTypeahead()
    const setOpen = (key: string, open: boolean) => {
      const expanded = store.get().expanded.filter((other) => other !== key)
      store.set({ expanded: open ? [...expanded, key] : expanded })
    }
    const isOpen = (key: string) => store.get().expanded.includes(key)
    const choose = (key: string) => {
      store.set({ selected: key })
      if (tree.isBranch(key)) {
        setOpen(key, !isOpen(key))
      }
    }
    return {
      tree,
      roving,
      choose,
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if (event.altKey || event.ctrlKey || event.metaKey) {
          return
        }
        const branch = tree.isBranch(key)
        const open = branch && isOpen(key)
        const parent = tree.parent(key)
        if (event.key === "ArrowRight") {
          event.preventDefault()
          const [first] = tree.children(key)
          if (branch && !open) {
            setOpen(key, true)
          } else if (open && first) {
            roving.focus(first)
          }
        } else if (event.key === "ArrowLeft") {
          event.preventDefault()
          if (open) {
            setOpen(key, false)
          } else if (parent) {
            roving.focus(parent)
          }
        } else if (
          event.key === "Enter" ||
          (event.key === " " && !typeahead.active())
        ) {
          event.preventDefault()
          choose(key)
        } else if (event.key === "*") {
          event.preventDefault()
          const siblings = tree.children(parent).filter(tree.isBranch)
          store.set({
            expanded: [...new Set([...store.get().expanded, ...siblings])],
          })
        } else if (!roving.keydown(event, el) && isTypeaheadKey(event)) {
          event.preventDefault()
          const shown = tree.visible(store.get().expanded)
          const index = typeahead(
            event.key,
            shown.map(nameOf),
            shown.indexOf(key)
          )
          if (index !== -1) {
            roving.focus(shown[index])
          }
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    tree: slot<object, { shown: readonly string[]; expanded: string[] }>({
      state: (state, { api }) => ({
        shown: api.tree.visible(state.expanded),
        expanded: state.expanded,
      }),
      attrs: () => ({ role: "tree" }),
    }),
    item: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const { tree } = part.api
        const { index, size } = tree.position(part.key)
        return {
          role: "treeitem",
          "aria-level": String(tree.level(part.key)),
          "aria-posinset": String(index),
          "aria-setsize": String(size),
          "aria-expanded": tree.isBranch(part.key)
            ? String(state.expanded.includes(part.key))
            : undefined,
          "aria-selected": String(state.selected === part.key),
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({ "--level": String(tree.level(part.key)) }),
        }
      },
      on: {
        click: (_event, { api, key }) => api.choose(key),
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    details: slot<object, SelectedInfo>({
      state: (state, { api }) => {
        const key = state.selected
        const files = api.tree
          .descendants(key)
          .filter((below) => !api.tree.isBranch(below)).length
        return {
          name: nameOf(key),
          path: ["website", ...api.tree.ancestors(key).map(nameOf)],
          kind: api.tree.isBranch(key) ? "Folder" : kinds[extensionOf(key)],
          size: api.tree.isBranch(key)
            ? files
              ? `${files} ${files === 1 ? "file" : "files"}`
              : "Empty"
            : sizes[key],
        }
      },
      attrs: () => ({ role: "region" }),
    }),
  }),
})

const parts = createParts(explorer, {
  root: "div",
  tree: "div",
  item: "div",
  details: "div",
})

const Explorer = parts.Root

const ExplorerTree = parts.Tree

const ExplorerItem = parts.Item

const ExplorerDetails = parts.Details

function FileIcon({ name }: { name: string }) {
  const extension = extensionOf(name)
  if (extension === "jpg" || extension === "svg") {
    return <FileImageIcon aria-hidden="true" />
  }
  if (extension === "json") {
    return <FileCogIcon aria-hidden="true" />
  }
  if (extension === "md") {
    return <FileTextIcon aria-hidden="true" />
  }
  return <FileCodeIcon aria-hidden="true" />
}

function Example() {
  return (
    <Explorer>
      <ExplorerTree aria-label="Files">
        {({ shown, expanded }) =>
          shown.map((key) => (
            <ExplorerItem key={key} value={key}>
              {sizes[key] ? (
                <FileIcon name={key} />
              ) : (
                <>
                  <ChevronRightIcon aria-hidden="true" data-mirror />
                  {expanded.includes(key) ? (
                    <FolderOpenIcon aria-hidden="true" />
                  ) : (
                    <FolderIcon aria-hidden="true" />
                  )}
                </>
              )}
              <span>{nameOf(key)}</span>
            </ExplorerItem>
          ))
        }
      </ExplorerTree>
      <ExplorerDetails aria-label="Details">
        {({ name, path, kind, size }) => (
          <>
            {kind === "Folder" ? (
              <FolderIcon aria-hidden="true" />
            ) : (
              <FileIcon name={name} />
            )}
            <h3>{name}</h3>
            <span data-slot="hint">{path.join(" / ")}</span>
            <dl>
              <dt>Kind</dt>
              <dd>{kind}</dd>
              <dt>{kind === "Folder" ? "Contents" : "Size"}</dt>
              <dd>{size}</dd>
            </dl>
          </>
        )}
      </ExplorerDetails>
    </Explorer>
  )
}

export { Example }
