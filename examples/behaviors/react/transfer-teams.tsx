import * as React from "react"
import {
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  spatialMove,
  transferMessage,
  type TransferDraft,
  type TransferLists,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const teams: Record<string, string> = {
  unassigned: "Unassigned",
  design: "Design",
  support: "Support",
}

const people: Record<string, { name: string; role: string }> = {
  ana: { name: "Ana", role: "Designer" },
  ben: { name: "Ben", role: "Writer" },
  chloe: { name: "Chloe", role: "Designer" },
  dev: { name: "Dev", role: "Analyst" },
  emi: { name: "Emi", role: "Engineer" },
  finn: { name: "Finn", role: "Engineer" },
  gus: { name: "Gus", role: "Manager" },
}

type StaffingState = {
  lists: TransferLists
  focused: string | null
  moving: TransferDraft | null
}

const staffing = definePrimitive({
  name: "staffing",
  state: (): StaffingState => ({
    lists: {
      unassigned: ["ana", "ben", "emi", "finn"],
      design: ["chloe", "dev"],
      support: ["gus"],
    },
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    const nearest = spatialMove()
    return {
      roving: createRovingFocus<StaffingState, { value: string }>(context, {
        slot: "person",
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
      transfer: createTransfer<StaffingState>(context, {
        key: "lists",
        draft: "moving",
        set: (value, details) => change("lists", value, details),
        order: () => Object.keys(teams),
        label: (key) => people[key].name,
        listLabel: (list) => teams[list],
        message: (message) =>
          message.type !== "drop"
            ? transferMessage(message)
            : message.list === teams.unassigned
              ? `${message.label} is unassigned.`
              : `${message.label} joined ${message.list}.`,
        createAutoScroll: false,
      }),
    }
  },
  slots: (slot) => ({
    root: slot<object, { lists: TransferLists }>({
      state: (state, { api }) => ({ lists: api.transfer.lists(state) }),
      attrs: () => ({ role: "group" }),
    }),
    team: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ role: "listbox" }),
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    person: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-selected": String(part.api.transfer.moving(state, part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": part.api.transfer.dragging(state, part.key)
          ? ""
          : undefined,
        style: "touch-action:none;user-select:none",
      }),
      on: {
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
  }),
})

const parts = createParts(staffing, { root: "div", team: "div", person: "div" })

const Staffing = parts.Root

const StaffingTeam = parts.Team

const StaffingPerson = parts.Person

function Example() {
  return (
    <Staffing aria-label="Team assignments">
      {({ lists }) =>
        Object.keys(teams).map((team) => (
          <div key={team} data-slot="staffing-group">
            <div data-slot="staffing-head">
              {teams[team]}
              <span>{lists[team].length}</span>
            </div>
            <StaffingTeam value={team} aria-label={teams[team]}>
              {lists[team].map((person) => (
                <StaffingPerson key={person} value={person}>
                  <span data-slot="staffing-initial" aria-hidden="true">
                    {people[person].name[0]}
                  </span>
                  <span data-slot="staffing-name">{people[person].name}</span>
                  <span data-slot="staffing-role">{people[person].role}</span>
                </StaffingPerson>
              ))}
            </StaffingTeam>
          </div>
        ))
      }
    </Staffing>
  )
}

export { Example }
