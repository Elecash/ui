import * as React from "react"
import { bindLayer, definePrimitive, keepFocus, position } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu"
import { createParts } from "@ui-sdk/react/primitive"
import { BellIcon, EllipsisIcon } from "lucide-react"

const notifications = [
  {
    id: "comment",
    name: "Maya",
    text: "commented on Launch plan",
    time: "2 min ago",
  },
  {
    id: "assign",
    name: "Leo",
    text: "assigned you Homepage copy",
    time: "18 min ago",
  },
  {
    id: "share",
    name: "Priya",
    text: "shared Spring roadmap",
    time: "1 hour ago",
  },
  {
    id: "reply",
    name: "Sam",
    text: "replied to your comment",
    time: "Yesterday",
  },
]

const tasks = [
  { name: "Write homepage copy", owner: "You", due: "Today" },
  { name: "Review pricing page", owner: "Maya", due: "Thu" },
  { name: "Plan launch email", owner: "Leo", due: "Fri" },
  { name: "Record product tour", owner: "Priya", due: "Mon" },
  { name: "Update help articles", owner: "Sam", due: "Mon" },
  { name: "Send press kit", owner: "You", due: "Tue" },
]

function toggled(list: string[], id: string) {
  return list.includes(id)
    ? list.filter((other) => other !== id)
    : [...list, id]
}

const updates = definePrimitive({
  name: "updates",
  state: () => ({ open: false }),
  api: (context) => {
    const { store } = context
    return {
      trigger: () => context.element("trigger"),
      toggle: () => store.set({ open: !store.get().open }),
      close() {
        store.set({ open: false })
        keepFocus(() => context.element("trigger"))
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    trigger: slot({
      attrs: (state, { id }) => ({
        type: "button",
        "aria-haspopup": "dialog",
        "aria-expanded": String(state.open),
        "aria-controls": state.open ? `${id}-panel` : undefined,
      }),
      press: ({ api }) => api.toggle(),
    }),
    panel: slot({
      present: (state) => state.open,
      attrs: (_state, { id }) => ({
        id: `${id}-panel`,
        role: "dialog",
        "aria-label": "Notifications",
      }),
      bind: (el, { api }) => {
        const stopLayer = bindLayer(el, {
          topLayer: true,
          contains: (target) => !!api.trigger()?.contains(target),
          onDismiss: () => api.close(),
        })
        const stopPosition = position(api.trigger, el, {
          side: "bottom",
          align: "end",
          sideOffset: 6,
          collisionPadding: 8,
        })
        el.querySelector("button")?.focus({ preventScroll: true })
        return () => {
          stopPosition()
          stopLayer()
        }
      },
    }),
  }),
})

const parts = createParts(updates, {
  root: "div",
  trigger: "button",
  panel: "div",
})

const Updates = parts.Root

const UpdatesTrigger = parts.Trigger

const UpdatesPanel = parts.Panel

function Example() {
  const [unread, setUnread] = React.useState(["comment", "assign"])
  const [muted, setMuted] = React.useState<string[]>([])
  return (
    <Updates>
      <header>
        <h3>Launch Plan</h3>
        <UpdatesTrigger
          render={<Button data-variant="ghost" data-shape="round" />}
          aria-label={
            unread.length
              ? `Notifications, ${unread.length} unread`
              : "Notifications"
          }
        >
          <BellIcon aria-hidden="true" />
          {unread.length > 0 && <span data-slot="badge">{unread.length}</span>}
        </UpdatesTrigger>
      </header>
      <table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Owner</th>
            <th>Due</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.name}>
              <td>{task.name}</td>
              <td>{task.owner}</td>
              <td>{task.due}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <UpdatesPanel>
        <header>
          <h3>Notifications</h3>
          <Button
            data-variant="ghost"
            data-size="sm"
            aria-disabled={unread.length ? undefined : "true"}
            onClick={() => setUnread([])}
          >
            Mark All as Read
          </Button>
        </header>
        <ol>
          {notifications.map((item) => (
            <li
              key={item.id}
              data-unread={unread.includes(item.id) ? "" : undefined}
            >
              <span data-slot="initials">{item.name[0]}</span>
              <span>
                <strong>{item.name}</strong> {item.text}
                <span data-slot="hint">
                  {muted.includes(item.id) ? `${item.time}, muted` : item.time}
                </span>
              </span>
              <Menu
                onAction={(action) =>
                  action === "read"
                    ? setUnread(toggled(unread, item.id))
                    : setMuted(toggled(muted, item.id))
                }
              >
                <MenuTrigger
                  data-variant="ghost"
                  data-size="sm"
                  aria-label={`Options for ${item.name}'s notification`}
                >
                  <EllipsisIcon aria-hidden="true" />
                </MenuTrigger>
                <MenuContent>
                  <MenuItem value="read">
                    {unread.includes(item.id)
                      ? "Mark as Read"
                      : "Mark as Unread"}
                  </MenuItem>
                  <MenuItem value="mute">
                    {muted.includes(item.id) ? "Unmute Thread" : "Mute Thread"}
                  </MenuItem>
                </MenuContent>
              </Menu>
            </li>
          ))}
        </ol>
      </UpdatesPanel>
    </Updates>
  )
}

export { Example }
