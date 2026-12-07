import * as React from "react"
import {
  createChange,
  createRovingFocus,
  createTreeReorder,
  css,
  definePrimitive,
  subtreeEnd,
  treeReorderMessage,
  type TreeReorderDraft,
  type TreeReorderRow,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import { FrameIcon, LockIcon } from "lucide-react"

const frames: Record<string, string> = {
  header: "Header",
  logo: "Logo",
  menu: "Menu",
  hero: "Hero",
  heading: "Heading",
  signup: "Sign Up",
  gallery: "Gallery",
  footer: "Footer",
}

const siblingOf = (
  rows: readonly TreeReorderRow[],
  key: string,
  by: -1 | 1
) => {
  const index = rows.findIndex((row) => row.key === key)
  const depth = rows[index].depth
  let at = by < 0 ? index - 1 : subtreeEnd(rows, index)
  while (by < 0 && at >= 0 && rows[at].depth > depth) {
    at--
  }
  return rows[at]?.depth === depth ? at : -1
}

type LayerpanelState = {
  rows: TreeReorderRow[]
  locked: string[]
  selected: string
  focused: string | null
  moving: TreeReorderDraft | null
}

const canShift = (state: LayerpanelState, by: -1 | 1) =>
  !state.locked.includes(state.selected) &&
  siblingOf(state.rows, state.selected, by) >= 0

const layerpanel = definePrimitive({
  name: "layerpanel",
  state: (): LayerpanelState => ({
    rows: [
      { key: "header", depth: 0 },
      { key: "logo", depth: 1 },
      { key: "menu", depth: 1 },
      { key: "hero", depth: 0 },
      { key: "heading", depth: 1 },
      { key: "signup", depth: 1 },
      { key: "gallery", depth: 0 },
      { key: "footer", depth: 0 },
    ],
    locked: ["header"],
    selected: "signup",
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<LayerpanelState, { value: string }>(
      context,
      { slot: "layer", key: "focused" }
    )
    const tree = createTreeReorder<LayerpanelState>(context, {
      key: "rows",
      draft: "moving",
      set: (value, details) => change("rows", value, details),
      indent: () => 16,
      disabled: (key) => store.get().locked.includes(key),
      label: (key) => frames[key],
      message: (message) =>
        message.type === "drop"
          ? `${message.label} is now ${message.position} of ${message.total} in ${message.parent ?? "the page"}.`
          : treeReorderMessage(message),
    })
    return {
      roving,
      tree,
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if (tree.keydown(event, key)) {
          return
        }
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault()
        }
        roving.keydown(event, el)
      },
      select(key: string) {
        store.set({ selected: key })
      },
      shift(by: -1 | 1) {
        const state = store.get()
        if (!canShift(state, by)) {
          return
        }
        const { rows, selected } = state
        const at = siblingOf(rows, selected, by)
        tree.move(
          selected,
          by < 0 ? rows[at].key : (rows[subtreeEnd(rows, at)]?.key ?? null),
          rows[at].depth
        )
      },
      toggleLock() {
        const { locked, selected } = store.get()
        store.set({
          locked: locked.includes(selected)
            ? locked.filter((key) => key !== selected)
            : [...locked, selected],
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    up: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": String(!canShift(state, -1)),
      }),
      press: ({ api }) => api.shift(-1),
    }),
    down: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": String(!canShift(state, 1)),
      }),
      press: ({ api }) => api.shift(1),
    }),
    lock: slot({
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.locked.includes(state.selected)),
      }),
      press: ({ api }) => api.toggleLock(),
    }),
    canvas: slot<object, { rows: TreeReorderRow[]; selected: string }>({
      state: (state, { api }) => ({
        rows: api.tree.rows(state),
        selected: state.selected,
      }),
      attrs: () => ({ role: "img" }),
    }),
    list: slot<object, { rows: TreeReorderRow[] }>({
      state: (state, { api }) => ({ rows: api.tree.rows(state) }),
      attrs: (_state, { id }) => ({
        role: "tree",
        "aria-describedby": `${id}-keys`,
      }),
    }),
    layer: slot<{ value: string }, { locked: boolean }>({
      props: { value: "string" },
      state: (state, { key }) => ({ locked: state.locked.includes(key) }),
      attrs: (state, part) => {
        const depth =
          part.api.tree.rows(state).find((row) => row.key === part.key)
            ?.depth ?? 0
        return {
          role: "treeitem",
          "aria-level": String(depth + 1),
          "aria-selected": String(state.selected === part.key),
          tabindex: part.api.roving.tabIndex(state, part),
          "data-moving": part.api.tree.moving(state, part.key) ? "" : undefined,
          "data-dragging": part.api.tree.dragging(state, part.key)
            ? ""
            : undefined,
          style: css({
            "--depth": String(depth),
            "touch-action": "none",
            "user-select": "none",
          }),
        }
      },
      on: {
        focus: (_event, { api, key }) => api.select(key),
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
    keys: slot({
      attrs: (_state, { id }) => ({ id: `${id}-keys`, hidden: "" }),
    }),
  }),
})

const parts = createParts(layerpanel, {
  root: "div",
  up: "button",
  down: "button",
  lock: "button",
  canvas: "div",
  list: "div",
  layer: "div",
  keys: "p",
})

const Layerpanel = parts.Root

const LayerpanelUp = parts.Up

const LayerpanelDown = parts.Down

const LayerpanelLock = parts.Lock

const LayerpanelCanvas = parts.Canvas

const LayerpanelList = parts.List

const LayerpanelLayer = parts.Layer

const LayerpanelKeys = parts.Keys

function Frames({
  rows,
  parent,
  selected,
}: {
  rows: TreeReorderRow[]
  parent: number
  selected: string
}) {
  const end = parent < 0 ? rows.length : subtreeEnd(rows, parent)
  const children: React.ReactNode[] = []
  for (let at = parent + 1; at < end; at = subtreeEnd(rows, at)) {
    children.push(
      <div
        key={rows[at].key}
        data-slot="layerpanel-frame"
        data-selected={rows[at].key === selected ? "" : undefined}
      >
        <span>{frames[rows[at].key]}</span>
        <Frames rows={rows} parent={at} selected={selected} />
      </div>
    )
  }
  return children
}

function Example() {
  return (
    <Layerpanel>
      <div data-slot="controls">
        <LayerpanelUp render={<Button data-size="sm" />}>Move Up</LayerpanelUp>
        <LayerpanelDown render={<Button data-size="sm" />}>
          Move Down
        </LayerpanelDown>
        <LayerpanelLock render={<Button data-size="sm" />}>Lock</LayerpanelLock>
      </div>
      <div data-slot="layerpanel-window">
        <LayerpanelCanvas aria-label="Page layout">
          {({ rows, selected }) => (
            <Frames rows={rows} parent={-1} selected={selected} />
          )}
        </LayerpanelCanvas>
        <LayerpanelList aria-label="Layers">
          {({ rows }) =>
            rows.map((row) => (
              <LayerpanelLayer key={row.key} value={row.key}>
                {({ locked }) => (
                  <>
                    <FrameIcon aria-hidden="true" />
                    <span>{frames[row.key]}</span>
                    {locked && (
                      <>
                        <LockIcon aria-hidden="true" />
                        <span data-slot="visually-hidden">Locked</span>
                      </>
                    )}
                  </>
                )}
              </LayerpanelLayer>
            ))
          }
        </LayerpanelList>
      </div>
      <LayerpanelKeys>
        Space picks up a layer with the layers inside it. Up and Down move it,
        Left and Right change its level, Space drops it and Escape puts it back.
        A locked layer stays where it is.
      </LayerpanelKeys>
    </Layerpanel>
  )
}

export { Example }
