import * as React from "react"
import {
  announce,
  createFocusRecovery,
  createRovingFocus,
  definePrimitive,
  selects,
} from "@ui-sdk/core"
import { Field, FieldControl, FieldLabel } from "@ui-sdk/react/field"
import { createParts } from "@ui-sdk/react/primitive"
import { Textarea } from "@ui-sdk/react/textarea"
import { X } from "lucide-react"

const invited = ["Ana", "Ben", "Chloe", "Deepa", "Emil"]

type RecipientsState = { people: string[]; focused: string | null }

type PersonProps = { value: string; index: number }

const recipients = definePrimitive({
  name: "recipients",
  state: (): RecipientsState => ({ people: invited, focused: null }),
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<RecipientsState, PersonProps>(context, {
      slot: "person",
      key: "focused",
      orientation: () => "horizontal",
    })
    const recovery = createFocusRecovery<PersonProps>({
      fallback: (lost) => {
        const people = roving.items()
        return (
          (people[lost.props.index - 1] ?? people[0])?.el ??
          context.element("input")
        )
      },
    })
    return {
      roving,
      recovery,
      add(input: HTMLInputElement) {
        const name = input.value.trim()
        const { people } = store.get()
        input.value = ""
        const taken = people.some(
          (other) => other.toLowerCase() === name.toLowerCase()
        )
        if (name && !taken) {
          store.set({ people: [...people, name] })
        }
      },
      remove(name: string) {
        const { people } = store.get()
        store.set({ people: people.filter((other) => other !== name) })
        announce(`${name} removed.`)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { people: string[] }>({
      state: (state) => ({ people: state.people }),
    }),
    label: slot({
      attrs: (_state, part) => ({ for: `${part.id}-input` }),
    }),
    list: slot({ attrs: () => ({ role: "list" }) }),
    person: slot<PersonProps>({
      props: { value: "string", index: "number" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        role: "listitem",
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      on: {
        keydown: (event, { el, api, key }) => {
          if (event.key === "Backspace" || event.key === "Delete") {
            event.preventDefault()
            api.remove(key)
          } else {
            api.roving.keydown(event, el!)
          }
        },
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.recovery.bind(el, part),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
    remove: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button", tabindex: "-1" }),
      press: ({ api, key }) => api.remove(key),
    }),
    input: slot({
      attrs: (_state, part) => ({
        id: `${part.id}-input`,
        type: "text",
        autocomplete: "off",
        enterkeyhint: "done",
      }),
      on: {
        keydown: (event, { el, api, store }) => {
          const input = el as HTMLInputElement
          if (event.key === "Enter") {
            event.preventDefault()
            api.add(input)
          } else if (event.key === "Backspace" && !input.value) {
            api.roving.focus(store.get().people.at(-1))
          }
        },
      },
    }),
  }),
})

const parts = createParts(recipients, {
  root: "div",
  label: "label",
  list: "div",
  person: "div",
  remove: "button",
  input: "input",
})

const Recipients = parts.Root

const RecipientsLabel = parts.Label

const RecipientsList = parts.List

const RecipientsPerson = parts.Person

const RecipientsRemove = parts.Remove

const RecipientsInput = parts.Input

function Example() {
  return (
    <div data-slot="draft" role="group" aria-label="New message">
      <h3>New message</h3>
      <Recipients>
        {({ people }) => (
          <>
            <RecipientsLabel>To</RecipientsLabel>
            <div data-slot="draft-people">
              <RecipientsList aria-label="Recipients">
                {people.map((name, index) => (
                  <RecipientsPerson key={name} value={name} index={index}>
                    <span>{name}</span>
                    <RecipientsRemove
                      value={name}
                      aria-label={`Remove ${name}`}
                    >
                      <X aria-hidden="true" />
                    </RecipientsRemove>
                  </RecipientsPerson>
                ))}
              </RecipientsList>
              <RecipientsInput placeholder="Add a name" />
            </div>
          </>
        )}
      </Recipients>
      <Field>
        <FieldLabel>Subject</FieldLabel>
        <FieldControl defaultValue="Picnic on Saturday" />
      </Field>
      <Field>
        <FieldLabel>Message</FieldLabel>
        <Textarea defaultValue="The picnic is on. Bring a blanket and something to share." />
      </Field>
    </div>
  )
}

export { Example }
