import * as React from "react"
import {
  announce,
  createChange,
  createRovingFocus,
  createSelection,
  definePrimitive,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon, MinusIcon } from "lucide-react"

const people: Record<string, { name: string; email: string; role: string }> = {
  noor: { name: "Noor", email: "noor@example.com", role: "Owner" },
  mateo: { name: "Mateo", email: "mateo@example.com", role: "Admin" },
  yuki: { name: "Yuki", email: "yuki@example.com", role: "Member" },
  amara: { name: "Amara", email: "amara@example.com", role: "Member" },
  jonas: { name: "Jonas", email: "jonas@example.com", role: "Member" },
}

const owner = "noor"

const others = Object.keys(people).filter((key) => key !== owner)

type RosterState = {
  value: string[]
  roles: Record<string, string>
  focused: string | null
}

const roster = definePrimitive({
  name: "roster",
  state: (): RosterState => ({
    value: [],
    roles: Object.fromEntries(
      Object.entries(people).map(([key, person]) => [key, person.role])
    ),
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const roving = createRovingFocus<RosterState, { value: string }>(context, {
      slot: "member",
      key: "focused",
    })
    const selection = createSelection(context, {
      key: "value",
      set: (value, details) => change("value", value, details),
      order: () => roving.items().map((item) => item.key),
      multiple: () => true,
      selectable: (key) => key !== owner,
    })
    return {
      roving,
      selection,
      press(event: MouseEvent, key: string) {
        const why = { reason: "item-press" as const, event }
        if (event.shiftKey) {
          selection.extend(key, why)
        } else {
          selection.toggle(key, why)
        }
      },
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if ((event.metaKey || event.ctrlKey) && event.key === "a") {
          event.preventDefault()
          selection.toggleAll({ reason: "list-navigation", event })
        } else if (event.key === " ") {
          event.preventDefault()
          selection.toggle(key, { reason: "item-press", event })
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
      assign(role: string) {
        const { value, roles } = store.get()
        if (value.length) {
          const changed = Object.fromEntries(value.map((key) => [key, role]))
          store.set({ roles: { ...roles, ...changed } })
          announce(
            value.length === 1
              ? `${people[value[0]].name} is now ${role === "Admin" ? "an admin" : "a member"}.`
              : `${value.length} people are now ${role.toLowerCase()}s.`
          )
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { selected: number; roles: Record<string, string> }>({
      state: (state) => ({ selected: state.value.length, roles: state.roles }),
    }),
    table: slot({
      attrs: () => ({ role: "grid", "aria-multiselectable": "true" }),
    }),
    all: slot({
      attrs: (state) => ({
        type: "button",
        role: "checkbox",
        "aria-label": "Select all members",
        "aria-checked":
          state.value.length === 0
            ? "false"
            : state.value.length === others.length
              ? "true"
              : "mixed",
      }),
      press: ({ api }, event) =>
        api.selection.toggleAll({ reason: "select-all", event }),
    }),
    member: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        "aria-selected":
          part.key === owner
            ? undefined
            : String(state.value.includes(part.key)),
        "aria-disabled": part.key === owner ? "true" : undefined,
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      on: {
        click: (event, { api, key }) => api.press(event, key),
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.value.length ? undefined : "true",
      }),
      press: ({ api, key }) => api.assign(key),
    }),
  }),
})

const parts = createParts(roster, {
  root: "div",
  table: "table",
  all: "button",
  member: "tr",
  action: "button",
})

const Roster = parts.Root

const RosterTable = parts.Table

const RosterAll = parts.All

const RosterMember = parts.Member

const RosterAction = parts.Action

function Example() {
  return (
    <Roster>
      {({ selected, roles }) => (
        <>
          <div data-slot="roster-bar">
            <span data-slot="roster-count" role="status">
              {selected
                ? `${selected} selected`
                : `${Object.keys(people).length} people`}
            </span>
            <RosterAction value="Admin">Make Admin</RosterAction>
            <RosterAction value="Member">Make Member</RosterAction>
          </div>
          <RosterTable aria-label="Team members">
            <thead>
              <tr>
                <th>
                  <RosterAll>
                    <CheckIcon aria-hidden="true" />
                    <MinusIcon aria-hidden="true" />
                  </RosterAll>
                </th>
                <th>Name</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(people).map(([key, person]) => (
                <RosterMember key={key} value={key}>
                  <td>
                    <span data-slot="roster-check" aria-hidden="true">
                      <CheckIcon />
                    </span>
                  </td>
                  <td>
                    {person.name}
                    <span data-slot="hint">{person.email}</span>
                  </td>
                  <td>{roles[key]}</td>
                </RosterMember>
              ))}
            </tbody>
          </RosterTable>
        </>
      )}
    </Roster>
  )
}

export { Example }
