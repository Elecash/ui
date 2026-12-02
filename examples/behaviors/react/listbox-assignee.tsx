import * as React from "react"
import {
  createChange,
  createListbox,
  definePrimitive,
  selects,
  type ChangeDetails,
} from "@ui-sdk/core"
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react"

type Person = { name: string; team: string; color: string; away?: boolean }

const people: Record<string, Person> = {
  amara: { name: "Amara", team: "Design", color: "#f5c542" },
  ben: { name: "Ben", team: "Finance", color: "#7cc4f8" },
  chidi: { name: "Chidi", team: "Support", color: "#f59bb5", away: true },
  elena: { name: "Elena", team: "Sales", color: "#8fd694" },
  mateo: { name: "Mateo", team: "Design", color: "#c3a6f5" },
  maya: { name: "Maya", team: "Product", color: "#f7a660" },
}

type AssigneeState = { value: string; highlighted: string | null }

type AssigneeOptions = {
  value?: string
  onValueChange?: (value: string, details: ChangeDetails<"item-press">) => void
  onChoose?: (value: string) => void
}

type PersonProps = { value: string; label: string; disabled?: boolean }

const assigneePicker = definePrimitive({
  name: "assignee-picker",
  options: {
    value: "string",
    onValueChange: "callback",
    onChoose: "callback",
  },
  controlled: ["value"],
  state: (options: AssigneeOptions): AssigneeState => ({
    value: options.value ?? "",
    highlighted: null,
  }),
  sync: (options) =>
    options.value === undefined ? {} : { value: options.value },
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const listbox = createListbox(context, { key: "highlighted" })
    const choose = (key: string, event?: Event) => {
      if (context.props<PersonProps>("option", key)?.disabled) {
        return
      }
      change("value", key, { reason: "item-press", event })
      context.options().onChoose?.(key)
    }
    return {
      listbox,
      choose,
      keydown(event: KeyboardEvent) {
        const { highlighted } = store.get()
        if (listbox.keydown(event) !== undefined || highlighted === null) {
          return
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          choose(highlighted, event)
        }
      },
      hover(key: string, event: PointerEvent) {
        const disabled = context.props<PersonProps>("option", key)?.disabled
        if (
          event.pointerType !== "touch" &&
          !disabled &&
          store.get().highlighted !== key
        ) {
          listbox.highlight(key, { event })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "listbox",
      keys: [
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
        "PageUp",
        "PageDown",
        "Enter",
        " ",
        "typeahead",
      ],
      attrs: () => ({ tabindex: "-1" }),
      on: { keydown: (event, { api }) => api.keydown(event) },
    }),
    option: slot<PersonProps>({
      role: "option",
      focus: "roving",
      props: { value: "string", label: "string", disabled: "boolean" },
      selects: selects({ highlighted: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        ...part.api.listbox.attrs(state, part),
        "aria-selected": String(state.value === part.key),
      }),
      press: ({ key, api }, event) => api.choose(key, event),
      on: {
        pointermove: (event, { key, api }) => api.hover(key, event),
      },
      bind: (el, part) => part.api.listbox.bind(el, part),
    }),
  }),
})

const parts = createParts(assigneePicker, { root: "div", option: "div" })

const AssigneePicker = parts.Root

const AssigneePickerOption = parts.Option

function Face({ person }: { person: Person }) {
  return (
    <span
      data-slot="assign-task-face"
      aria-hidden="true"
      style={{ "--face": person.color } as React.CSSProperties}
    >
      {person.name[0]}
    </span>
  )
}

function Example() {
  const [assignee, setAssignee] = React.useState("maya")
  const [open, setOpen] = React.useState(false)
  return (
    <div data-slot="assign-task">
      <h3>Plan the spring picnic</h3>
      <dl>
        <div>
          <dt>Assignee</dt>
          <dd>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger
                aria-label={`Assignee, ${people[assignee].name}`}
                data-variant="ghost"
                data-size="sm"
              >
                <Face person={people[assignee]} />
                {people[assignee].name}
                <ChevronsUpDownIcon aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent
                aria-label="Assign to"
                align="start"
                initialFocus='[aria-selected="true"]'
              >
                <AssigneePicker
                  aria-label="Teammates"
                  value={assignee}
                  onValueChange={setAssignee}
                  onChoose={() => setOpen(false)}
                >
                  {Object.entries(people).map(([key, person]) => (
                    <AssigneePickerOption
                      key={key}
                      value={key}
                      label={person.name}
                      disabled={person.away}
                    >
                      <Face person={person} />
                      {person.name}
                      <span data-slot="hint">
                        {person.away ? "Away" : person.team}
                      </span>
                      <CheckIcon aria-hidden="true" />
                    </AssigneePickerOption>
                  ))}
                </AssigneePicker>
              </PopoverContent>
            </Popover>
          </dd>
        </div>
        <div>
          <dt>Due</dt>
          <dd>Friday</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>In progress</dd>
        </div>
      </dl>
      <p>
        Book the pavilion by the lake, order lunch for twenty, and send the
        invite to the whole team.
      </p>
      <p data-slot="assign-task-footer">Added by Elena on Monday</p>
    </div>
  )
}

export { Example }
