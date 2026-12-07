import * as React from "react"
import {
  createLocalStorage,
  createPreference,
  createRovingFocus,
  definePrimitive,
} from "@ui-sdk/core"
import { Preferences } from "@ui-sdk/react/preferences"
import { createParts } from "@ui-sdk/react/primitive"
import {
  CalendarIcon,
  FolderIcon,
  HouseIcon,
  InboxIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SettingsIcon,
} from "lucide-react"

const pages = {
  home: {
    label: "Home",
    icon: HouseIcon,
    count: 0,
    rows: [
      ["Good morning, Maya", "Three things need you today"],
      ["Spring catalog", "Ana left two comments"],
      ["Team offsite", "Leo booked the cabin"],
    ],
  },
  inbox: {
    label: "Inbox",
    icon: InboxIcon,
    count: 3,
    rows: [
      ["Ana", "Notes from the photo shoot"],
      ["Leo", "Cabin is booked for Friday"],
      ["Sam", "Can we move the review?"],
    ],
  },
  projects: {
    label: "Projects",
    icon: FolderIcon,
    count: 0,
    rows: [
      ["Spring catalog", "12 of 18 tasks done"],
      ["Garden redesign", "Waiting on samples"],
      ["Team offsite", "Planning"],
    ],
  },
  calendar: {
    label: "Calendar",
    icon: CalendarIcon,
    count: 0,
    rows: [
      ["9:30", "Standup"],
      ["12:00", "Lunch with Ana"],
      ["15:00", "Design review"],
    ],
  },
  settings: {
    label: "Settings",
    icon: SettingsIcon,
    count: 0,
    rows: [
      ["Profile", "Name, photo and time zone"],
      ["Notifications", "Email and push"],
      ["Members", "Five people"],
    ],
  },
}

type PageKey = keyof typeof pages

const sidebar = createPreference({
  values: ["expanded", "collapsed"],
  defaultValue: "expanded",
  attribute: "data-sidebar",
  storage: createLocalStorage("ui-sdk-sidebar"),
})

type SidenavState = {
  sidebar: typeof sidebar.initialState
  page: PageKey
  focused: string | null
}

const sidenav = definePrimitive({
  name: "sidenav",
  state: (): SidenavState => ({
    sidebar: sidebar.initialState,
    page: "inbox",
    focused: null,
  }),
  api: (context) => ({
    roving: createRovingFocus<SidenavState, { value: string }>(context, {
      slot: "link",
      key: "focused",
      preferred: (link) => link.key === context.store.get().page,
      claims: (state, link) => link.key === state.page,
    }),
    toggle(event?: Event) {
      const collapsed = context.store.get().sidebar.value === "collapsed"
      sidebar.set(collapsed ? "expanded" : "collapsed", {
        reason: "toggle-press",
        event,
      })
    },
    open(page: PageKey) {
      context.store.set({ page })
    },
  }),
  slots: (slot) => ({
    root: slot<object, { page: PageKey }>({
      state: (state) => ({ page: state.page }),
      bind: (_el, part) => sidebar.follow(part.store, "sidebar"),
    }),
    sidebar: slot({
      attrs: (_state, { id }) => ({ id: `${id}-sidebar` }),
    }),
    toggle: slot({
      attrs: (state, { id }) => ({
        type: "button",
        "aria-expanded": String(state.sidebar.value === "expanded"),
        "aria-controls": `${id}-sidebar`,
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
    link: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-current": state.page === part.key ? "page" : undefined,
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      press: ({ api, key }) => api.open(key as PageKey),
      on: {
        keydown: (event, { el, api }) => api.roving.keydown(event, el!),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(sidenav, {
  root: "div",
  sidebar: "nav",
  toggle: "button",
  link: "button",
})

const Sidenav = parts.Root

const SidenavSidebar = parts.Sidebar

const SidenavToggle = parts.Toggle

const SidenavLink = parts.Link

function Example() {
  return (
    <Preferences preferences={[sidebar]}>
      <Sidenav>
        {({ page }) => (
          <>
            <SidenavSidebar aria-label="Workspace">
              <div data-slot="sidenav-header">
                <span data-slot="sidenav-team" aria-hidden="true">
                  M
                </span>
                <strong>Maya&apos;s Team</strong>
                <SidenavToggle aria-label="Sidebar">
                  <PanelLeftCloseIcon
                    aria-hidden="true"
                    data-mirror=""
                    data-show="expanded"
                  />
                  <PanelLeftOpenIcon
                    aria-hidden="true"
                    data-mirror=""
                    data-show="collapsed"
                  />
                </SidenavToggle>
              </div>
              {Object.entries(pages).map(
                ([key, { label, icon: Icon, count }]) => (
                  <SidenavLink key={key} value={key}>
                    <Icon aria-hidden="true" />
                    <span data-slot="sidenav-label">{label}</span>
                    {count ? (
                      <span data-slot="sidenav-count">
                        <span data-slot="visually-hidden">, </span>
                        {count}
                        <span data-slot="visually-hidden"> new</span>
                      </span>
                    ) : null}
                  </SidenavLink>
                )
              )}
            </SidenavSidebar>
            <div data-slot="sidenav-main">
              <h3>{pages[page].label}</h3>
              <ul>
                {pages[page].rows.map(([title, detail]) => (
                  <li key={title}>
                    <strong>{title}</strong>
                    <span data-slot="hint">{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </Sidenav>
    </Preferences>
  )
}

export {
  Example,
  sidebar,
  Sidenav,
  sidenav,
  SidenavLink,
  SidenavSidebar,
  SidenavToggle,
  type SidenavState,
}
