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
import { GripVerticalIcon } from "lucide-react"

const sections: Record<string, { title: string; minutes: number }> = {
  welcome: { title: "Welcome", minutes: 2 },
  work: { title: "How We Work", minutes: 3 },
  hours: { title: "Working Hours", minutes: 4 },
  meetings: { title: "Meetings", minutes: 5 },
  planning: { title: "Weekly Planning", minutes: 2 },
  leave: { title: "Time Off", minutes: 1 },
  holidays: { title: "Holidays", minutes: 3 },
  equipment: { title: "Equipment", minutes: 6 },
}

const numbersOf = (rows: TreeReorderRow[]) => {
  const counts: number[] = []
  return rows.map((row) => {
    counts.length = row.depth + 1
    counts[row.depth] = (counts[row.depth] ?? 0) + 1
    return counts.join(".")
  })
}

type HandbookState = {
  rows: TreeReorderRow[]
  focused: string | null
  moving: TreeReorderDraft | null
}

const handbook = definePrimitive({
  name: "handbook",
  state: (): HandbookState => ({
    rows: [
      { key: "welcome", depth: 0 },
      { key: "work", depth: 0 },
      { key: "hours", depth: 1 },
      { key: "meetings", depth: 1 },
      { key: "planning", depth: 2 },
      { key: "leave", depth: 0 },
      { key: "holidays", depth: 1 },
      { key: "equipment", depth: 0 },
    ],
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      roving: createRovingFocus<HandbookState, { value: string }>(context, {
        slot: "section",
        key: "focused",
      }),
      tree: createTreeReorder<HandbookState>(context, {
        key: "rows",
        draft: "moving",
        set: (value, details) => change("rows", value, details),
        indent: () => 24,
        label: (key) => sections[key].title,
        preview: true,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    list: slot<object, { rows: TreeReorderRow[] }>({
      state: (state, { api }) => ({ rows: api.tree.rows(state) }),
      attrs: (_state, { id }) => ({
        role: "tree",
        "aria-describedby": `${id}-keys`,
      }),
    }),
    section: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const depth =
          part.api.tree.rows(state).find((row) => row.key === part.key)
            ?.depth ?? 0
        return {
          role: "treeitem",
          "aria-level": String(depth + 1),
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
        keydown: (event, { el, api, key }) =>
          api.tree.keydown(event, key) || api.roving.keydown(event, el!),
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

const parts = createParts(handbook, {
  root: "div",
  list: "div",
  section: "div",
  keys: "p",
})

const Handbook = parts.Root

const HandbookList = parts.List

const HandbookSection = parts.Section

const HandbookKeys = parts.Keys

function Example() {
  return (
    <Handbook>
      <div data-slot="handbook-header">
        <h3>Team Handbook</h3>
        <span data-slot="hint">Outline</span>
      </div>
      <HandbookList aria-label="Team Handbook outline">
        {({ rows }) => {
          const numbers = numbersOf(rows)
          return rows.map((row, index) => (
            <HandbookSection key={row.key} value={row.key}>
              <GripVerticalIcon aria-hidden="true" />
              <span data-slot="handbook-number">{numbers[index]}</span>
              <span data-slot="handbook-title">{sections[row.key].title}</span>
              <span data-slot="hint">{sections[row.key].minutes} min</span>
            </HandbookSection>
          ))
        }}
      </HandbookList>
      <HandbookKeys>
        Press Space to pick up a section with everything under it. Up and Down
        move it, Left and Right change its level, Space drops it and Escape puts
        it back.
      </HandbookKeys>
    </Handbook>
  )
}

export { Example }
