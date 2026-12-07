import * as React from "react"
import {
  createRovingFocus,
  createTreeCollection,
  css,
  definePrimitive,
  toggleTreeChecked,
  treeCheckedStates,
  treeDataNodes,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import {
  CheckIcon,
  ChevronRightIcon,
  FolderIcon,
  MinusIcon,
} from "lucide-react"
import { useLog } from "../../shared/react/log"

const folders = [
  {
    value: "documents",
    label: "Documents",
    children: [
      {
        value: "documents/work",
        label: "Work",
        children: [
          { value: "documents/work/reports", label: "Reports" },
          { value: "documents/work/slides", label: "Slides" },
        ],
      },
      { value: "documents/taxes", label: "Taxes" },
      { value: "documents/letters", label: "Letters" },
    ],
  },
  {
    value: "photos",
    label: "Photos",
    children: [
      { value: "photos/2023", label: "2023" },
      { value: "photos/2024", label: "2024" },
      { value: "photos/screenshots", label: "Screenshots" },
    ],
  },
  { value: "music", label: "Music" },
  { value: "downloads", label: "Downloads" },
]

const gigabytes: Record<string, number> = {
  "documents/work/reports": 1.4,
  "documents/work/slides": 2.6,
  "documents/taxes": 0.3,
  "documents/letters": 0.1,
  "photos/2023": 24.8,
  "photos/2024": 31.2,
  "photos/screenshots": 1.9,
  music: 12.5,
  downloads: 8.7,
}

const nodes = treeDataNodes(folders)
const tree = createTreeCollection(nodes)
const labels = new Map(nodes.map((node) => [node.key, node.item.label]))

const sizeOf = (key: string) =>
  tree.isBranch(key)
    ? tree
        .descendants(key)
        .reduce((sum, below) => sum + (gigabytes[below] ?? 0), 0)
    : gigabytes[key]

const size = (value: number) => `${value.toFixed(1)} GB`

type BackupPlanOptions = { onBackUp?: (folders: string[]) => void }

type BackupPlanState = {
  folders: string[]
  expanded: string[]
  focused: string | null
}

const backupPlan = definePrimitive({
  name: "backup-plan",
  options: { onBackUp: "callback" },
  state: (_options: BackupPlanOptions): BackupPlanState => ({
    folders: ["documents", "photos/2024"],
    expanded: ["photos"],
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<BackupPlanState, { value: string }>(
      context,
      { slot: "folder", key: "focused" }
    )
    const setExpanded = (key: string, open: boolean) => {
      const expanded = store.get().expanded.filter((other) => other !== key)
      store.set({ expanded: open ? [...expanded, key] : expanded })
    }
    let states = {
      folders: [] as string[],
      read: treeCheckedStates(tree, [], "trunk"),
    }
    const check = (key: string) =>
      store.set({
        folders: toggleTreeChecked(tree, store.get().folders, key, {
          strategy: "trunk",
        }),
      })
    return {
      roving,
      checkedOf(state: BackupPlanState, key: string) {
        if (states.folders !== state.folders) {
          states = {
            folders: state.folders,
            read: treeCheckedStates(tree, state.folders, "trunk"),
          }
        }
        return states.read(key)
      },
      click(event: MouseEvent, key: string) {
        if (context.element("toggle", key)?.contains(event.target as Node)) {
          setExpanded(key, !store.get().expanded.includes(key))
        } else {
          check(key)
        }
      },
      backUp() {
        context.options().onBackUp?.(store.get().folders)
      },
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        const isOpen = store.get().expanded.includes(key)
        const parent = tree.parent(key)
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault()
          check(key)
        } else if (event.key === "ArrowRight" && tree.isBranch(key)) {
          event.preventDefault()
          if (isOpen) {
            roving.focus(tree.children(key)[0])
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
    tree: slot<object, { rows: readonly string[] }>({
      state: (state) => ({ rows: tree.visible(state.expanded) }),
      attrs: () => ({ role: "tree" }),
    }),
    folder: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const checked = part.api.checkedOf(state, part.key)
        const position = tree.position(part.key)
        return {
          role: "treeitem",
          "aria-level": String(tree.level(part.key)),
          "aria-posinset": String(position.index),
          "aria-setsize": String(position.size),
          "aria-expanded": tree.isBranch(part.key)
            ? String(state.expanded.includes(part.key))
            : undefined,
          "aria-checked":
            checked === "indeterminate" ? "mixed" : String(checked),
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({ "--depth": String(tree.level(part.key) - 1) }),
        }
      },
      on: {
        click: (event, { api, key }) => api.click(event, key),
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    toggle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ "aria-hidden": "true" }),
    }),
    summary: slot<object, { total: number; count: number }>({
      state: (state) => ({
        total: state.folders.reduce((sum, key) => sum + sizeOf(key), 0),
        count: state.folders.length,
      }),
    }),
    start: slot({
      attrs: (state) => ({
        type: "button",
        disabled: state.folders.length ? undefined : "",
      }),
      press: ({ api }) => api.backUp(),
    }),
  }),
})

const parts = createParts(backupPlan, {
  root: "div",
  tree: "div",
  folder: "div",
  toggle: "span",
  summary: "div",
  start: "button",
})

const BackupPlan = parts.Root

const BackupPlanTree = parts.Tree

const BackupPlanFolder = parts.Folder

const BackupPlanToggle = parts.Toggle

const BackupPlanSummary = parts.Summary

const BackupPlanStart = parts.Start

function Example() {
  const log = useLog()
  return (
    <BackupPlan
      onBackUp={(checked: string[]) => log(`Backing up ${checked.join(", ")}`)}
    >
      <BackupPlanTree aria-label="Folders to back up">
        {({ rows }) =>
          rows.map((key) => (
            <BackupPlanFolder key={key} value={key}>
              {tree.isBranch(key) ? (
                <BackupPlanToggle value={key}>
                  <ChevronRightIcon />
                </BackupPlanToggle>
              ) : (
                <span data-slot="backup-plan-spacer" />
              )}
              <span data-slot="backup-plan-box">
                <CheckIcon aria-hidden="true" />
                <MinusIcon aria-hidden="true" />
              </span>
              <FolderIcon aria-hidden="true" />
              <span>{labels.get(key)}</span>
              <span data-slot="hint">{size(sizeOf(key))}</span>
            </BackupPlanFolder>
          ))
        }
      </BackupPlanTree>
      <BackupPlanSummary>
        {({ total, count }) => (
          <>
            <span data-slot="stack">
              <strong>{size(total)}</strong>
              <span data-slot="hint">
                {count
                  ? `In ${count} ${count === 1 ? "folder" : "folders"}`
                  : "Nothing selected"}
              </span>
            </span>
            <BackupPlanStart render={<Button data-size="sm" />}>
              Back Up Now
            </BackupPlanStart>
          </>
        )}
      </BackupPlanSummary>
    </BackupPlan>
  )
}

export {
  BackupPlan,
  backupPlan,
  BackupPlanFolder,
  type BackupPlanOptions,
  BackupPlanStart,
  type BackupPlanState,
  BackupPlanSummary,
  BackupPlanToggle,
  BackupPlanTree,
  Example,
}
