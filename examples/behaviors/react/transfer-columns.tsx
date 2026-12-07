import * as React from "react"
import {
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  spatialMove,
  type TransferDraft,
  type TransferLists,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import { ChevronLeftIcon, ChevronRightIcon, LockIcon } from "lucide-react"

const columns: Record<string, string> = {
  name: "Name",
  role: "Role",
  team: "Team",
  status: "Status",
  city: "City",
  joined: "Joined",
}

const sides: Record<string, string> = { hidden: "Hidden", shown: "Shown" }

const locked = "name"

const members: Record<string, string>[] = [
  {
    name: "Ana",
    role: "Designer",
    team: "Design",
    status: "Active",
    city: "Lisbon",
    joined: "2021",
  },
  {
    name: "Ben",
    role: "Writer",
    team: "Support",
    status: "Away",
    city: "Oslo",
    joined: "2023",
  },
  {
    name: "Chloe",
    role: "Engineer",
    team: "Mobile",
    status: "Active",
    city: "Lima",
    joined: "2019",
  },
]

type ChooserState = {
  lists: TransferLists
  focused: string | null
  picked: string | null
  moving: TransferDraft | null
}

const chooser = definePrimitive({
  name: "columnchooser",
  state: (): ChooserState => ({
    lists: {
      hidden: ["city", "joined"],
      shown: ["name", "role", "team", "status"],
    },
    focused: null,
    picked: null,
    moving: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const nearest = spatialMove()
    const transfer = createTransfer<ChooserState>(context, {
      key: "lists",
      draft: "moving",
      set: (value, details) => change("lists", value, details),
      order: () => Object.keys(sides),
      accepts: (key, list) => key !== locked || list === "shown",
      label: (key) => columns[key],
      listLabel: (list) => `${sides[list]} columns`,
      createAutoScroll: false,
    })
    return {
      roving: createRovingFocus<ChooserState, { value: string }>(context, {
        slot: "column",
        key: "focused",
        move: (event, group) => {
          const arrow =
            event.key.startsWith("Arrow") &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey
          return nearest(event, group) ?? (arrow ? group.from.key : undefined)
        },
      }),
      transfer,
      pick: (key: string) => store.set({ picked: key }),
      send(to: string) {
        const { picked, lists } = store.get()
        const from = lists[to === "shown" ? "hidden" : "shown"]
        if (
          !picked ||
          !from.includes(picked) ||
          !transfer.move(picked, to, lists[to].length)
        ) {
          return
        }
        const index = from.indexOf(picked)
        store.set({ picked: from[index + 1] ?? from[index - 1] ?? picked })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { lists: TransferLists }>({
      state: (state, { api }) => ({ lists: api.transfer.lists(state) }),
      attrs: () => ({ role: "group" }),
    }),
    list: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ role: "listbox" }),
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    column: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-selected": String(state.picked === part.key),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-moving": part.api.transfer.moving(state, part.key)
          ? ""
          : undefined,
        "data-dragging": part.api.transfer.dragging(state, part.key)
          ? ""
          : undefined,
        style: "touch-action:none;user-select:none",
      }),
      on: {
        focus: (_event, { api, key }) => api.pick(key),
        keydown: (event, { el, api, key }) =>
          api.transfer.keydown(event, key) || api.roving.keydown(event, el!),
        pointerdown: (event, { api, key }) =>
          api.transfer.pointerdown(event, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.transfer.bindItem(el, part.key),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
    show: slot({
      attrs: (state) => ({
        type: "button",
        "aria-label": "Show Column",
        "aria-disabled":
          state.picked && state.lists.hidden.includes(state.picked)
            ? undefined
            : "true",
      }),
      press: ({ api }) => api.send("shown"),
    }),
    hide: slot({
      attrs: (state) => ({
        type: "button",
        "aria-label": "Hide Column",
        "aria-disabled":
          state.picked &&
          state.picked !== locked &&
          state.lists.shown.includes(state.picked)
            ? undefined
            : "true",
      }),
      press: ({ api }) => api.send("hidden"),
    }),
  }),
})

const parts = createParts(chooser, {
  root: "div",
  list: "div",
  column: "div",
  show: "button",
  hide: "button",
})

const Chooser = parts.Root

const ChooserList = parts.List

const ChooserColumn = parts.Column

const ChooserShow = parts.Show

const ChooserHide = parts.Hide

function Example() {
  return (
    <Chooser aria-label="Table columns">
      {({ lists }) => (
        <>
          <div data-slot="columnchooser-panel">
            {Object.keys(sides).map((side) => (
              <React.Fragment key={side}>
                <div data-slot="columnchooser-side">
                  <span data-slot="columnchooser-head">
                    {sides[side]}
                    <span>{lists[side].length}</span>
                  </span>
                  <ChooserList
                    value={side}
                    aria-label={`${sides[side]} columns`}
                  >
                    {lists[side].map((column) => (
                      <ChooserColumn key={column} value={column}>
                        {columns[column]}
                        {column === locked && (
                          <LockIcon role="img" aria-label="Always shown" />
                        )}
                      </ChooserColumn>
                    ))}
                  </ChooserList>
                </div>
                {side === "hidden" && (
                  <div data-slot="columnchooser-actions">
                    <ChooserShow render={<Button data-size="sm" />}>
                      <ChevronRightIcon aria-hidden="true" />
                    </ChooserShow>
                    <ChooserHide render={<Button data-size="sm" />}>
                      <ChevronLeftIcon aria-hidden="true" />
                    </ChooserHide>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
          <div
            data-slot="columnchooser-preview"
            role="region"
            aria-label="Preview"
            tabIndex={0}
          >
            <table aria-label="Members">
              <thead>
                <tr>
                  {lists.shown.map((column) => (
                    <th key={column} scope="col">
                      {columns[column]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.name}>
                    {lists.shown.map((column) => (
                      <td key={column}>{member[column]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Chooser>
  )
}

export { Example }
