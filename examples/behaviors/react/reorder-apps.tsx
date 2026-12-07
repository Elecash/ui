import * as React from "react"
import {
  createChange,
  createReorder,
  createRovingFocus,
  css,
  definePrimitive,
  spatialMove,
  type ReorderDraft,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  BatteryMediumIcon,
  CalendarIcon,
  CameraIcon,
  ClockIcon,
  CloudSunIcon,
  FolderIcon,
  ImageIcon,
  MailIcon,
  MapIcon,
  MessageCircleIcon,
  MusicIcon,
  NotebookPenIcon,
  SettingsIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"

const apps: Record<string, { name: string; icon: LucideIcon; color: string }> =
  {
    mail: { name: "Mail", icon: MailIcon, color: "#7cc4f8" },
    calendar: { name: "Calendar", icon: CalendarIcon, color: "#f59bb5" },
    photos: { name: "Photos", icon: ImageIcon, color: "#f5c542" },
    camera: { name: "Camera", icon: CameraIcon, color: "#b8b8b4" },
    maps: { name: "Maps", icon: MapIcon, color: "#8fd694" },
    weather: { name: "Weather", icon: CloudSunIcon, color: "#9ad5f0" },
    clock: { name: "Clock", icon: ClockIcon, color: "#f7a86b" },
    notes: { name: "Notes", icon: NotebookPenIcon, color: "#f2df7a" },
    music: { name: "Music", icon: MusicIcon, color: "#f28b82" },
    messages: { name: "Messages", icon: MessageCircleIcon, color: "#9fe0b0" },
    files: { name: "Files", icon: FolderIcon, color: "#b9a3f5" },
    settings: { name: "Settings", icon: SettingsIcon, color: "#c9c9c5" },
  }

type HomeScreenState = {
  value: string[]
  focused: string | null
  moving: ReorderDraft | null
}

const homeScreen = definePrimitive({
  name: "homescreen",
  state: (): HomeScreenState => ({
    value: Object.keys(apps),
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      roving: createRovingFocus<HomeScreenState, { value: string }>(context, {
        slot: "app",
        key: "focused",
        move: spatialMove(),
      }),
      reorder: createReorder<HomeScreenState>(context, {
        slot: "app",
        key: "value",
        draft: "moving",
        set: (value, details) => change("value", value, details),
        orientation: () => "grid",
        label: (key) => apps[key].name,
      }),
    }
  },
  slots: (slot) => ({
    root: slot<object, { order: string[] }>({
      state: (state, { api }) => ({ order: api.reorder.order(state) }),
    }),
    grid: slot({
      attrs: (state) => ({
        role: "listbox",
        "aria-roledescription": "sortable grid",
        style: css({ "--count": state.value.length }),
      }),
    }),
    app: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-roledescription": "sortable item",
        "aria-selected": String(part.api.reorder.moving(state, part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": part.api.reorder.dragging(state, part.key)
          ? ""
          : undefined,
        style: css({
          "--index": part.api.reorder.order(state).indexOf(part.key),
          "touch-action": "none",
        }),
      }),
      on: {
        keydown: (event, { el, api, key }) =>
          api.reorder.keydown(event, key) || api.roving.keydown(event, el!),
        pointerdown: (event, { api, key }) =>
          api.reorder.pointerdown(event, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.reorder.bind(el, part),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
  }),
})

const parts = createParts(homeScreen, {
  root: "div",
  grid: "div",
  app: "div",
})

const HomeScreen = parts.Root

const HomeScreenGrid = parts.Grid

const HomeScreenApp = parts.App

function Example() {
  const hint = React.useId()
  return (
    <HomeScreen>
      {({ order }) => (
        <>
          <div data-slot="homescreen-status" aria-hidden="true">
            <span>10:30</span>
            <WifiIcon />
            <BatteryMediumIcon />
          </div>
          <HomeScreenGrid aria-label="Apps">
            {order.map((key) => {
              const { name, icon: Icon, color } = apps[key]
              return (
                <HomeScreenApp key={key} value={key} aria-describedby={hint}>
                  <span
                    data-slot="homescreen-icon"
                    style={{ "--app": color } as React.CSSProperties}
                  >
                    <Icon aria-hidden="true" />
                  </span>
                  {name}
                </HomeScreenApp>
              )
            })}
          </HomeScreenGrid>
          <span id={hint} data-slot="visually-hidden">
            Press Space to pick up an app, the arrow keys to move it, and Space
            to drop it.
          </span>
        </>
      )}
    </HomeScreen>
  )
}

export { Example }
