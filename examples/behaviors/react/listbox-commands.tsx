import * as React from "react"
import {
  createListbox,
  definePrimitive,
  formatShortcut,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  BellIcon,
  BellPlusIcon,
  CalendarIcon,
  FilePlusIcon,
  FolderPlusIcon,
  HouseIcon,
  InboxIcon,
  KeyboardIcon,
  LogOutIcon,
  SunMoonIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react"
import { useLog } from "../../shared/react/log"

type Command = {
  value: string
  label: string
  icon: LucideIcon
  shortcut?: string
  keywords?: string[]
}

type Section = { type: "group"; label: string; items: Command[] }

const sections: Section[] = [
  {
    type: "group",
    label: "Create",
    items: [
      {
        value: "new-note",
        label: "New Note",
        icon: FilePlusIcon,
        shortcut: "mod+n",
        keywords: ["add", "write", "page"],
      },
      {
        value: "new-folder",
        label: "New Folder",
        icon: FolderPlusIcon,
        shortcut: "mod+shift+n",
        keywords: ["add", "group"],
      },
      {
        value: "new-reminder",
        label: "New Reminder",
        icon: BellPlusIcon,
        keywords: ["add", "alarm", "later"],
      },
    ],
  },
  {
    type: "group",
    label: "Go To",
    items: [
      { value: "home", label: "Home", icon: HouseIcon, shortcut: "mod+1" },
      {
        value: "inbox",
        label: "Inbox",
        icon: InboxIcon,
        shortcut: "mod+2",
        keywords: ["messages", "unread"],
      },
      {
        value: "calendar",
        label: "Calendar",
        icon: CalendarIcon,
        shortcut: "mod+3",
        keywords: ["schedule", "today"],
      },
      {
        value: "trash",
        label: "Trash",
        icon: Trash2Icon,
        keywords: ["deleted", "bin"],
      },
    ],
  },
  {
    type: "group",
    label: "Settings",
    items: [
      {
        value: "theme",
        label: "Switch Theme",
        icon: SunMoonIcon,
        keywords: ["dark", "light", "appearance"],
      },
      {
        value: "notifications",
        label: "Notifications",
        icon: BellIcon,
        keywords: ["alerts", "sounds", "mute"],
      },
      {
        value: "shortcuts",
        label: "Keyboard Shortcuts",
        icon: KeyboardIcon,
        shortcut: "mod+/",
        keywords: ["keys", "help"],
      },
      {
        value: "sign-out",
        label: "Sign Out",
        icon: LogOutIcon,
        keywords: ["log out", "leave"],
      },
    ],
  },
]

type LauncherState = { query: string; highlighted: string | null }

type LauncherOptions = { onRun?: (command: Command) => void }

const launcher = definePrimitive({
  name: "launcher",
  options: { onRun: "callback" },
  state: (_options: LauncherOptions): LauncherState => ({
    query: "",
    highlighted: sections[0].items[0].value,
  }),
  api: (context) => {
    const { store } = context
    const listbox = createListbox(context, {
      key: "highlighted",
      focus: "virtual",
      items: () => sections,
      query: () => store.get().query,
    })
    const run = (key: string) => {
      const command = sections
        .flatMap((section) => section.items)
        .find((item) => item.value === key)!
      context.options().onRun?.(command)
    }
    return {
      listbox,
      run,
      search(query: string) {
        store.set({ query })
        listbox.move("first")
      },
      keydown(event: KeyboardEvent) {
        const { highlighted } = store.get()
        if (event.key === "Enter" && highlighted !== null) {
          event.preventDefault()
          run(highlighted)
          return
        }
        listbox.keydown(event)
      },
      hover(key: string, event: PointerEvent) {
        if (event.pointerType !== "touch" && store.get().highlighted !== key) {
          listbox.highlight(key, { event })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    input: slot({
      attrs: (state, { id, api }) => ({
        role: "combobox",
        "aria-expanded": "true",
        "aria-controls": `${id}-list`,
        "aria-autocomplete": "list",
        "aria-activedescendant": api.listbox.activeId(state),
      }),
      on: {
        input: (event, { api }) =>
          api.search((event.target as HTMLInputElement).value),
        keydown: (event, { api }) => api.keydown(event),
      },
    }),
    list: slot<object, { sections: Section[] }>({
      state: (_state, { api }) => ({
        sections: api.listbox.items() as Section[],
      }),
      attrs: (_state, { id }) => ({ id: `${id}-list`, role: "listbox" }),
    }),
    option: slot<{ value: string }>({
      role: "option",
      focus: "active-descendant",
      props: { value: "string" },
      selects: selects({ highlighted: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        ...part.api.listbox.attrs(state, part),
        "aria-selected": String(state.highlighted === part.key),
      }),
      press: ({ key, api }) => api.run(key),
      on: {
        pointerdown: (event) => event.preventDefault(),
        pointermove: (event, { key, api }) => api.hover(key, event),
      },
      bind: (el, part) => part.api.listbox.bind(el, part),
    }),
    keys: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ "aria-hidden": "true" }),
      bind: (el, { key }) => {
        el.textContent = formatShortcut(key)
      },
    }),
    empty: slot({
      present: (_state, { api }) => api.listbox.count() === 0,
    }),
  }),
})

const parts = createParts(launcher, {
  root: "div",
  input: "input",
  list: "div",
  option: "div",
  keys: "kbd",
  empty: "p",
})

const Launcher = parts.Root

const LauncherInput = parts.Input

const LauncherList = parts.List

const LauncherOption = parts.Option

const LauncherKeys = parts.Keys

const LauncherEmpty = parts.Empty

function Example() {
  const log = useLog()
  return (
    <Launcher onRun={(command: Command) => log(`Ran ${command.label}`)}>
      <LauncherInput
        aria-label="Search commands"
        placeholder="Type a command or search"
      />
      <LauncherList aria-label="Commands">
        {({ sections }) =>
          sections.map((section) => (
            <div
              key={section.label}
              role="group"
              aria-label={section.label}
              data-slot="launcher-group"
            >
              <div data-slot="launcher-heading" aria-hidden="true">
                {section.label}
              </div>
              {section.items.map((command) => (
                <LauncherOption key={command.value} value={command.value}>
                  <command.icon aria-hidden="true" />
                  {command.label}
                  {command.shortcut && (
                    <LauncherKeys value={command.shortcut} />
                  )}
                </LauncherOption>
              ))}
            </div>
          ))
        }
      </LauncherList>
      <LauncherEmpty>No commands match your search.</LauncherEmpty>
      <div data-slot="launcher-footer" aria-hidden="true">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd>
          Move
        </span>
        <span>
          <kbd>↵</kbd>
          Run
        </span>
      </div>
    </Launcher>
  )
}

export { Example }
