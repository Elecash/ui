import * as React from "react"
import {
  createChange,
  createReorder,
  css,
  definePrimitive,
  type ReorderDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import {
  AtSignIcon,
  CalendarIcon,
  GripVerticalIcon,
  PhoneIcon,
  TextIcon,
  TypeIcon,
  type LucideIcon,
} from "lucide-react"

const fields: Record<
  string,
  { label: string; kind: string; icon: LucideIcon; required: boolean }
> = {
  name: {
    label: "Full name",
    kind: "Short text",
    icon: TypeIcon,
    required: true,
  },
  email: {
    label: "Email",
    kind: "Email address",
    icon: AtSignIcon,
    required: true,
  },
  phone: {
    label: "Phone",
    kind: "Phone number",
    icon: PhoneIcon,
    required: false,
  },
  date: {
    label: "Preferred date",
    kind: "Date",
    icon: CalendarIcon,
    required: false,
  },
  notes: { label: "Notes", kind: "Long text", icon: TextIcon, required: false },
}

type FormBuilderState = {
  value: string[]
  moving: ReorderDraft | null
}

const formBuilder = definePrimitive({
  name: "formbuilder",
  state: (): FormBuilderState => ({
    value: Object.keys(fields),
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      reorder: createReorder<FormBuilderState>(context, {
        slot: "field",
        key: "value",
        draft: "moving",
        set: (value, details) => change("value", value, details),
        label: (key) => fields[key].label,
      }),
    }
  },
  slots: (slot) => ({
    root: slot<object, { order: string[] }>({
      state: (state, { api }) => ({ order: api.reorder.order(state) }),
    }),
    list: slot({
      attrs: (state) => ({
        role: "list",
        style: css({ "--count": state.value.length }),
      }),
    }),
    field: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "listitem",
        "data-moving": part.api.reorder.moving(state, part.key)
          ? ""
          : undefined,
        "data-dragging": part.api.reorder.dragging(state, part.key)
          ? ""
          : undefined,
        style: css({
          "--index": part.api.reorder.order(state).indexOf(part.key),
        }),
      }),
      bind: (el, part) => part.api.reorder.bind(el, part),
    }),
    handle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, part) => ({
        type: "button",
        "aria-label": `Reorder ${fields[part.key].label}`,
        style: "touch-action:none",
      }),
      on: {
        keydown: (event, { api, key }) => api.reorder.keydown(event, key),
        pointerdown: (event, { api, key }) =>
          api.reorder.pointerdown(event, key),
      },
    }),
  }),
})

const parts = createParts(formBuilder, {
  root: "div",
  list: "div",
  field: "div",
  handle: "button",
})

const FormBuilder = parts.Root

const FormBuilderList = parts.List

const FormBuilderField = parts.Field

const FormBuilderHandle = parts.Handle

function Example() {
  const hint = React.useId()
  return (
    <FormBuilder>
      {({ order }) => (
        <>
          <div data-slot="formbuilder-head">
            <h3>Booking Request</h3>
            <span data-slot="hint">{order.length} fields</span>
          </div>
          <FormBuilderList aria-label="Fields">
            {order.map((key) => {
              const { label, kind, icon: Icon, required } = fields[key]
              return (
                <FormBuilderField key={key} value={key}>
                  <FormBuilderHandle value={key} aria-describedby={hint}>
                    <GripVerticalIcon aria-hidden="true" />
                  </FormBuilderHandle>
                  <span data-slot="media">
                    <Icon aria-hidden="true" />
                  </span>
                  <div data-slot="formbuilder-text">
                    <span>{label}</span>
                    <span data-slot="hint">{kind}</span>
                  </div>
                  <span data-slot="hint">Required</span>
                  <Switch
                    data-size="sm"
                    defaultChecked={required}
                    aria-label={`${label} is required`}
                  >
                    <SwitchThumb />
                  </Switch>
                </FormBuilderField>
              )
            })}
          </FormBuilderList>
          <span id={hint} data-slot="visually-hidden">
            Press Space to pick up the field, the arrow keys to move it, and
            Space to drop it.
          </span>
        </>
      )}
    </FormBuilder>
  )
}

export { Example }
