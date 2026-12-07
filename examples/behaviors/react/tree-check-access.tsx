import * as React from "react"
import {
  createTreeCollection,
  definePrimitive,
  toggleTreeChecked,
  treeCheckedStates,
  treeDataNodes,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon, LockIcon, MinusIcon } from "lucide-react"

const groups = [
  {
    value: "pages",
    label: "Pages",
    children: [
      { value: "pages.view", label: "View pages" },
      { value: "pages.edit", label: "Edit pages" },
      { value: "pages.publish", label: "Publish pages" },
      { value: "pages.delete", label: "Delete pages" },
    ],
  },
  {
    value: "members",
    label: "Members",
    children: [
      { value: "members.view", label: "See members" },
      { value: "members.invite", label: "Invite members" },
      { value: "members.remove", label: "Remove members" },
    ],
  },
  {
    value: "billing",
    label: "Billing",
    children: [
      { value: "billing.invoices", label: "View invoices" },
      { value: "billing.plan", label: "Change plan" },
    ],
  },
]

const required = ["pages.view"]

const tree = createTreeCollection(
  treeDataNodes([{ value: "editor", label: "Editor", children: groups }])
)

const permissionCount = tree.keys().filter((key) => !tree.isBranch(key)).length

type RoleAccessState = { granted: string[] }

const roleAccess = definePrimitive({
  name: "role-access",
  state: (): RoleAccessState => ({
    granted: ["pages.view", "pages.edit", "members.view", "billing.invoices"],
  }),
  api: (context) => {
    const { store } = context
    let states = { granted: [] as string[], read: treeCheckedStates(tree, []) }
    return {
      checkedOf(state: RoleAccessState, key: string) {
        if (states.granted !== state.granted) {
          states = {
            granted: state.granted,
            read: treeCheckedStates(tree, state.granted),
          }
        }
        return states.read(key)
      },
      toggle(key: string) {
        store.set({
          granted: toggleTreeChecked(tree, store.get().granted, key, {
            checkable: (node) => !required.includes(node),
          }),
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "group" }) }),
    count: slot<object, { count: number }>({
      state: (state) => ({ count: state.granted.length }),
    }),
    permission: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => {
        const checked = api.checkedOf(state, key)
        return {
          type: "button",
          role: "checkbox",
          "aria-checked":
            checked === "indeterminate" ? "mixed" : String(checked),
          "aria-readonly": required.includes(key) ? "true" : undefined,
        }
      },
      press: ({ api, key }) => api.toggle(key),
    }),
  }),
})

const parts = createParts(roleAccess, {
  root: "div",
  count: "span",
  permission: "button",
})

const RoleAccess = parts.Root

const RoleAccessCount = parts.Count

const RoleAccessPermission = parts.Permission

function Example() {
  const box = (key: string) => (
    <RoleAccessPermission value={key}>
      <CheckIcon aria-hidden="true" />
      <MinusIcon aria-hidden="true" />
    </RoleAccessPermission>
  )
  return (
    <RoleAccess aria-label="Editor permissions">
      <div data-slot="role-access-header">
        <label data-slot="label">
          {box("editor")}
          Editor
        </label>
        <RoleAccessCount>
          {({ count }) => `${count} of ${permissionCount} permissions`}
        </RoleAccessCount>
      </div>
      <div data-slot="role-access-groups">
        {groups.map((group) => (
          <div
            key={group.value}
            role="group"
            aria-label={group.label}
            data-slot="role-access-group"
          >
            <label data-slot="label">
              {box(group.value)}
              {group.label}
            </label>
            {group.children.map((permission) => (
              <label key={permission.value} data-slot="label">
                {box(permission.value)}
                {permission.label}
                {required.includes(permission.value) && (
                  <LockIcon role="img" aria-label="Required" />
                )}
              </label>
            ))}
          </div>
        ))}
      </div>
    </RoleAccess>
  )
}

export {
  Example,
  RoleAccess,
  roleAccess,
  RoleAccessCount,
  RoleAccessPermission,
  type RoleAccessState,
}
