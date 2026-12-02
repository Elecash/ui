import * as React from "react"
import { createChange, createInlineEdit, definePrimitive } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import { PencilIcon } from "lucide-react"

const maya = {
  name: "Maya",
  role: "Product designer",
  location: "Lisbon",
  about:
    "I design the tools our support team uses every day. Ask me about color, maps or sourdough.",
}

const placeholders: Record<string, string> = {
  role: "Add a role",
  location: "Add a location",
  about: "Add a few words about yourself",
}

type Profile = typeof maya

type MemberState = { profile: Profile; editing: string | null }

const labels: Record<string, string> = {
  name: "Name",
  role: "Role",
  location: "Location",
  about: "About",
}

const member = definePrimitive({
  name: "member",
  state: (): MemberState => ({ profile: maya, editing: null }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    return {
      edit: createInlineEdit<MemberState>(context, {
        key: "editing",
        value: (id) => store.get().profile[id as keyof Profile],
        commit: (id, text, details) =>
          (id !== "name" || !!text.trim()) &&
          change(
            "profile",
            { ...store.get().profile, [id]: text.trim() },
            details
          ),
      }),
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "group" }) }),
    field: slot<{ value: string }, { text: string; editing: boolean }>({
      props: { value: "string" },
      state: (state, { key }) => ({
        text: state.profile[key as keyof Profile],
        editing: state.editing === key,
      }),
    }),
    edit: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => ({
        type: "button",
        "aria-label": `Edit ${labels[key].toLowerCase()}`,
      }),
      press: ({ api, key }) => api.edit.start(key),
    }),
    input: slot({
      attrs: (state) => ({
        "aria-label": labels[state.editing!],
        required: state.editing === "name" ? "" : undefined,
        autocomplete: "off",
      }),
      on: {
        keydown: (event, { api }) => api.edit.inputKeydown(event),
        focusout: (event, { api }) => api.edit.end("focus-out", event),
      },
      bind: (el, { api }) => api.edit.bindInput(el as HTMLInputElement),
    }),
    textarea: slot({
      attrs: () => ({ "aria-label": labels.about, rows: "3" }),
      on: {
        keydown: (event, { api }) => api.edit.inputKeydown(event),
        focusout: (event, { api }) => api.edit.end("focus-out", event),
      },
      bind: (el, { api }) => api.edit.bindInput(el as HTMLTextAreaElement),
    }),
  }),
})

const parts = createParts(member, {
  root: "div",
  field: "div",
  edit: "button",
  input: "input",
  textarea: "textarea",
})

const Member = parts.Root

const MemberField = parts.Field

const MemberEdit = parts.Edit

const MemberInput = parts.Input

const MemberTextarea = parts.Textarea

function Field({ id }: { id: keyof Profile }) {
  return (
    <MemberField value={id}>
      {({ text, editing }) => (
        <>
          {editing ? (
            id === "about" ? (
              <MemberTextarea />
            ) : (
              <MemberInput />
            )
          ) : (
            <span data-slot="member-value" data-empty={text ? undefined : ""}>
              {text || placeholders[id]}
            </span>
          )}
          <MemberEdit
            value={id}
            render={<Button data-size="sm" data-variant="ghost" />}
          >
            <PencilIcon aria-hidden="true" />
          </MemberEdit>
        </>
      )}
    </MemberField>
  )
}

function Example() {
  return (
    <Member aria-label="Profile">
      <div data-slot="member-card">
        <div data-slot="member-header">
          <span data-slot="initials" aria-hidden="true">
            M
          </span>
          <div data-slot="member-names">
            <Field id="name" />
            <Field id="role" />
          </div>
        </div>
        <dl>
          <div>
            <dt>Location</dt>
            <dd>
              <Field id="location" />
            </dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>
              <span data-slot="member-value">maya@example.com</span>
            </dd>
          </div>
          <div>
            <dt>About</dt>
            <dd>
              <Field id="about" />
            </dd>
          </div>
        </dl>
      </div>
    </Member>
  )
}

export { Example }
