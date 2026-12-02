import * as React from "react"
import {
  byCell,
  createGridFocus,
  definePrimitive,
  selects,
  type GridCell,
} from "@ui-sdk/core"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const roles = ["Viewer", "Editor", "Admin", "Owner"]

const permissions = [
  { name: "View", about: "Open pages and files" },
  { name: "Comment", about: "Reply and leave notes" },
  { name: "Edit", about: "Change pages and files" },
  { name: "Publish", about: "Make pages public" },
  { name: "Invite", about: "Add people to the team" },
  { name: "Billing", about: "Change the plan" },
]

const defaults = [
  "View:Viewer",
  "View:Editor",
  "Comment:Editor",
  "Edit:Editor",
  "View:Admin",
  "Comment:Admin",
  "Edit:Admin",
  "Publish:Admin",
  "Invite:Admin",
]

type AccessState = { active: GridCell | null }

const access = definePrimitive({
  name: "access-matrix",
  state: (): AccessState => ({ active: null }),
  api: (context) => ({
    grid: createGridFocus<AccessState>(context, {
      key: "active",
      rows: () => permissions.length,
      cols: () => roles.length,
    }),
  }),
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "grid" }) }),
    row: slot<{ id: string }>({
      props: { id: "string" },
      attrs: () => ({ role: "row" }),
    }),
    role: slot<{ id: string; col: number }>({
      props: { col: "number" },
      attrs: (state, { props }) => ({
        role: "columnheader",
        "data-current": state.active?.col === props.col ? "" : undefined,
      }),
    }),
    permission: slot<{ id: string; row: number }>({
      props: { row: "number" },
      attrs: (state, { props }) => ({
        role: "rowheader",
        "data-current": state.active?.row === props.row ? "" : undefined,
      }),
    }),
    toggle: slot<{ id: string; row: number; col: number }>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell }),
      attrs: (state, { props, api }) => ({
        tabindex: api.grid.tabIndex(state, props),
      }),
      on: {
        keydown: (event, { api }) => api.grid.keydown(event),
        pointerdown: (event, { api, props }) =>
          api.grid.focus(props, { reason: "item-press", event }),
      },
      bind: (el, { api, props }) => api.grid.bind(el, props),
    }),
  }),
})

const parts = createParts(access, { root: "div", row: "div" })

const Access = parts.Root

const AccessRow = parts.Row

function AccessRole({ col, ...props }: { col: number } & PartProps<"div">) {
  return usePart(access, "role", { id: String(col), col }, props, "div")
}

function AccessPermission({
  row,
  ...props
}: { row: number } & PartProps<"div">) {
  return usePart(access, "permission", { id: String(row), row }, props, "div")
}

function AccessToggle({
  row,
  col,
  ...props
}: { row: number; col: number } & PartProps<"button">) {
  return usePart(
    access,
    "toggle",
    { id: `${row}:${col}`, row, col },
    props,
    "button"
  )
}

function Example() {
  const [granted, setGranted] = React.useState(defaults)
  return (
    <Access aria-label="Permissions by role">
      <AccessRow id="roles">
        <div role="columnheader" data-slot="access-matrix-corner">
          Permission
        </div>
        {roles.map((role, col) => (
          <AccessRole key={role} col={col}>
            {role}
          </AccessRole>
        ))}
      </AccessRow>
      {permissions.map(({ name, about }, row) => (
        <AccessRow key={name} id={name}>
          <AccessPermission row={row}>
            {name}
            <span data-slot="hint">{about}</span>
          </AccessPermission>
          {roles.map((role, col) => {
            const grant = `${name}:${role}`
            return (
              <div key={role} role="gridcell" data-slot="access-matrix-cell">
                <Checkbox
                  aria-label={`${role}, ${name}`}
                  checked={role === "Owner" || granted.includes(grant)}
                  readOnly={role === "Owner"}
                  onCheckedChange={(checked) =>
                    setGranted(
                      checked
                        ? [...granted, grant]
                        : granted.filter((other) => other !== grant)
                    )
                  }
                  render={<AccessToggle row={row} col={col} />}
                >
                  <CheckboxIndicator>
                    <CheckIcon aria-hidden="true" />
                  </CheckboxIndicator>
                </Checkbox>
              </div>
            )
          })}
        </AccessRow>
      ))}
    </Access>
  )
}

export { Example }
