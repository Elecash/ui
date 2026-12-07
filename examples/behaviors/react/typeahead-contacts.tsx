import * as React from "react"
import {
  createRovingFocus,
  createTypeahead,
  definePrimitive,
  isTypeaheadKey,
  labelOf,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const sections: Record<string, { name: string; team: string }[]> = {
  A: [
    { name: "Ada Brooks", team: "Design" },
    { name: "Ana Flores", team: "Sales" },
    { name: "Ana Ruiz", team: "Support" },
  ],
  D: [
    { name: "Dana Kim", team: "Finance" },
    { name: "Dev Patel", team: "Engineering" },
  ],
  J: [
    { name: "Jo Martin", team: "Design" },
    { name: "Jon Reyes", team: "Engineering" },
    { name: "Jonas Weber", team: "Sales" },
  ],
  L: [
    { name: "Lea Moreau", team: "Support" },
    { name: "Liam Shaw", team: "Engineering" },
  ],
  M: [
    { name: "Mia Tanaka", team: "Finance" },
    { name: "Mo Haddad", team: "Design" },
  ],
  S: [
    { name: "Sara Lund", team: "Sales" },
    { name: "Sofia Costa", team: "Engineering" },
  ],
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("")

type InviteesState = { invited: string[]; focused: string | null }

type PersonProps = { value: string }

const invitees = definePrimitive({
  name: "invitees",
  state: (): InviteesState => ({
    invited: ["Ana Flores", "Jon Reyes"],
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<InviteesState, PersonProps>(context, {
      slot: "person",
      key: "focused",
    })
    const typeahead = createTypeahead()
    const toggle = (name: string) => {
      const { invited } = store.get()
      store.set({
        invited: invited.includes(name)
          ? invited.filter((other) => other !== name)
          : [...invited, name],
      })
    }
    return {
      roving,
      toggle,
      keydown(event: KeyboardEvent, el: HTMLElement, name: string) {
        if (roving.keydown(event, el)) {
          return
        }
        if (
          event.key === "Enter" ||
          (event.key === " " && !typeahead.active())
        ) {
          event.preventDefault()
          toggle(name)
          return
        }
        if (!isTypeaheadKey(event)) {
          return
        }
        event.preventDefault()
        const items = roving.items()
        const index = typeahead(
          event.key,
          items.map((item) => labelOf(item.el)),
          items.findIndex((item) => item.el === el)
        )
        if (index !== -1) {
          roving.focus(items[index].key)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    count: slot<object, { count: number }>({
      state: (state) => ({ count: state.invited.length }),
    }),
    list: slot({
      attrs: () => ({ role: "listbox", "aria-multiselectable": "true" }),
    }),
    person: slot<PersonProps>({
      props: { value: "string" },
      selects: selects({
        invited: ({ key }) => [key],
        focused: ({ key }) => [key, null],
      }),
      attrs: (state, part) => ({
        role: "option",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-selected": String(state.invited.includes(part.key)),
      }),
      press: ({ api, key }) => api.toggle(key),
      on: {
        keydown: (event, { el, api, key }) => api.keydown(event, el!, key),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(invitees, {
  root: "div",
  count: "span",
  list: "div",
  person: "div",
})

const Invitees = parts.Root

const InviteesCount = parts.Count

const InviteesList = parts.List

const InviteesPerson = parts.Person

function Example() {
  const id = React.useId()
  return (
    <Invitees>
      <div data-slot="invitees-bar">
        <strong id={id}>Invite to Planning</strong>
        <InviteesCount>{({ count }) => `${count} invited`}</InviteesCount>
      </div>
      <InviteesList aria-labelledby={id}>
        {Object.entries(sections).map(([letter, people]) => (
          <div key={letter} role="group" aria-labelledby={`${id}-${letter}`}>
            <div data-slot="invitees-letter" id={`${id}-${letter}`}>
              {letter}
            </div>
            {people.map(({ name, team }) => (
              <InviteesPerson key={name} value={name}>
                <span data-slot="initials" aria-hidden="true">
                  {initials(name)}
                </span>
                <span>{name}</span>
                <span data-slot="hint">{team}</span>
                <CheckIcon aria-hidden="true" />
              </InviteesPerson>
            ))}
          </div>
        ))}
      </InviteesList>
    </Invitees>
  )
}

export { Example }
