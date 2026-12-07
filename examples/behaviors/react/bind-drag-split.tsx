import * as React from "react"
import {
  bindDrag,
  createChange,
  definePrimitive,
  dragThreshold,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  ArchiveIcon,
  InboxIcon,
  PanelLeftIcon,
  PencilLineIcon,
  SendIcon,
  type LucideIcon,
} from "lucide-react"

const folders: Record<
  string,
  { name: string; icon: LucideIcon; messages: [string, string][] }
> = {
  inbox: {
    name: "Inbox",
    icon: InboxIcon,
    messages: [
      ["Maya", "Lunch on Friday?"],
      ["Leo", "Photos from the trip"],
      ["Ana", "Book club pick for May"],
      ["Sam", "Weekend hike"],
    ],
  },
  drafts: {
    name: "Drafts",
    icon: PencilLineIcon,
    messages: [["Ivy", "Birthday plans"]],
  },
  sent: {
    name: "Sent",
    icon: SendIcon,
    messages: [
      ["Tom", "Moving day checklist"],
      ["Zoe", "The recipe you asked for"],
    ],
  },
  archive: {
    name: "Archive",
    icon: ArchiveIcon,
    messages: [
      ["Kai", "Concert tickets"],
      ["Uma", "Garden photos"],
      ["Raj", "Thanks for dinner"],
    ],
  },
}

const rail = 48
const minWidth = 128
const maxWidth = 280
const collapseAt = (rail + minWidth) / 2
const mainWidth = 96

type WorkspaceState = {
  folder: string
  size: number
  opened: number
  draft: number | null
}

const workspace = definePrimitive({
  name: "workspace",
  state: (): WorkspaceState => ({
    folder: "inbox",
    size: 160,
    opened: 160,
    draft: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const limit = () =>
      Math.min(maxWidth, context.element("root")!.clientWidth - mainWidth)
    const resize = (size: number, reason: string, event?: Event) => {
      if (size) {
        store.set({ opened: size })
      }
      change("size", size, { reason, event })
    }
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())
    return {
      open: (folder: string) => store.set({ folder }),
      toggle(event?: Event) {
        const { size, opened } = store.get()
        resize(size ? 0 : Math.min(opened, limit()), "press", event)
      },
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        const grab = event.clientX - context.element("sidebar")!.offsetWidth
        stop?.()
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x }) => {
            const pointer = Math.round(x - grab)
            const width = Math.min(limit(), Math.max(minWidth, pointer))
            store.set({ draft: pointer < collapseAt ? 0 : width })
          },
          onEnd: (end, canceled) => {
            const { draft } = store.get()
            stop = undefined
            store.set({ draft: null })
            if (!canceled && draft !== null) {
              resize(draft, "drag", end)
            }
          },
        })
      },
      keydown(event: KeyboardEvent) {
        const widest = limit()
        const size = Math.min(store.get().size, widest)
        const next = {
          ArrowLeft: size - 16 < minWidth ? 0 : size - 16,
          ArrowRight: size ? Math.min(widest, size + 16) : minWidth,
          Home: minWidth,
          End: widest,
          Enter: size ? 0 : Math.min(store.get().opened, widest),
        }[event.key]
        if (next === undefined) {
          return
        }
        event.preventDefault()
        resize(next, "keyboard", event)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { folder: string }>({
      state: (state) => ({ folder: state.folder }),
      attrs: (state) => {
        const size = state.draft ?? state.size
        return {
          style: `--sidebar:${size || rail}px`,
          "data-collapsed": size ? undefined : "",
          "data-dragging": state.draft === null ? undefined : "",
        }
      },
    }),
    sidebar: slot({
      attrs: (_state, { id }) => ({ id: `${id}-sidebar` }),
    }),
    folder: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "aria-current": state.folder === key ? "true" : undefined,
      }),
      press: ({ api, key }) => api.open(key),
    }),
    divider: slot({
      attrs: (state, { id }) => {
        const size = state.draft ?? state.size
        return {
          role: "separator",
          tabindex: "0",
          "aria-orientation": "vertical",
          "aria-controls": `${id}-sidebar`,
          "aria-valuenow": String(size || rail),
          "aria-valuemin": String(rail),
          "aria-valuemax": String(maxWidth),
          "aria-valuetext": size ? `${size} pixels` : "Collapsed",
          style: "touch-action:none",
        }
      },
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        keydown: (event, { api }) => api.keydown(event),
      },
    }),
    toggle: slot({
      attrs: (state, { id }) => ({
        type: "button",
        "aria-expanded": String((state.draft ?? state.size) > 0),
        "aria-controls": `${id}-sidebar`,
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
  }),
})

const parts = createParts(workspace, {
  root: "div",
  sidebar: "nav",
  folder: "button",
  divider: "div",
  toggle: "button",
})

const Workspace = parts.Root

const WorkspaceSidebar = parts.Sidebar

const WorkspaceFolder = parts.Folder

const WorkspaceDivider = parts.Divider

const WorkspaceToggle = parts.Toggle

function Example() {
  return (
    <Workspace>
      {({ folder }) => (
        <>
          <WorkspaceSidebar aria-label="Folders">
            {Object.entries(folders).map(
              ([key, { name, icon: Icon, messages }]) => (
                <WorkspaceFolder key={key} value={key}>
                  <Icon aria-hidden="true" />
                  {name}
                  <span data-slot="hint">{messages.length}</span>
                </WorkspaceFolder>
              )
            )}
          </WorkspaceSidebar>
          <WorkspaceDivider aria-label="Resize sidebar" />
          <div data-slot="workspace-main">
            <div data-slot="workspace-header">
              <WorkspaceToggle aria-label="Sidebar">
                <PanelLeftIcon aria-hidden="true" />
              </WorkspaceToggle>
              <h3>{folders[folder].name}</h3>
            </div>
            <ul data-slot="workspace-messages">
              {folders[folder].messages.map(([sender, subject]) => (
                <li key={subject}>
                  <strong>{sender}</strong>
                  <span data-slot="hint">{subject}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </Workspace>
  )
}

export { Example }
